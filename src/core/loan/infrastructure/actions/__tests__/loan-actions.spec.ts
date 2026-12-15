import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { loanAction } from '@/core/loan/infrastructure/actions/loan-actions'
import type { UserResponse } from '@/core/user/dto/responses/user.response'
import { me } from '@/core/user/infrastructure/actions/me'
import { prisma } from '@/lib/prisma/prisma'
import { FormResponse } from '@/lib/zod/form-response'
import {
  createAvailableBook,
  createLoan,
  createLoanedBook,
  createUser,
} from '@/tests/examples/factories'
import { UsersExamples } from '@/tests/examples/users.examples'

vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => ({ updateTag: vi.fn() }))
vi.mock('@/core/user/infrastructure/actions/me', () => ({ me: vi.fn() }))

const USER = ['ROLE_USER']
const MEMBER = ['ROLE_USER', 'ROLE_MEMBER']
const ADMIN = ['ROLE_USER', 'ROLE_ADMIN']
const ADMIN_MEMBER = ['ROLE_USER', 'ROLE_ADMIN', 'ROLE_MEMBER']

function signInAs(id: string, roles: string[]) {
  vi.mocked(me).mockResolvedValue({ id, roles } as unknown as UserResponse)
}

function run(action: 'loan' | 'return', bookId: string) {
  const data = new FormData()
  data.append('action', action)
  data.append('bookId', bookId)

  return loanAction(FormResponse.initialState({ action, bookId }), data)
}

async function actor(roles: string[]) {
  const user = await createUser(UsersExamples.basic())
  signInAs(user.id.value, roles)

  return user
}

async function loanedByAnotherMember() {
  const book = await createLoanedBook()
  const borrower = await createUser(UsersExamples.member())
  await createLoan(book, borrower)

  return book
}

async function stored() {
  return {
    books: await prisma.book.findMany(),
    history: await prisma.loanRegistry.findMany(),
    loans: await prisma.loan.findMany(),
  }
}

async function after(operation: string, table: string, statement: string) {
  await prisma.$executeRawUnsafe(`
    CREATE FUNCTION interfere() RETURNS trigger LANGUAGE plpgsql
    AS $$ BEGIN ${statement}; RETURN NULL; END $$`)
  await prisma.$executeRawUnsafe(`
    CREATE TRIGGER interfere AFTER ${operation} ON "${table}"
    FOR EACH ROW EXECUTE FUNCTION interfere()`)
}

function failOn(operation: string, table: string) {
  return after(operation, table, "RAISE EXCEPTION 'write failed'")
}

describe('loanAction', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(async () => {
    await prisma.$executeRaw`DROP FUNCTION IF EXISTS interfere CASCADE`
  })

  describe('loan', () => {
    it('should reject visitors', async () => {
      vi.mocked(me).mockResolvedValue(undefined)
      const book = await createAvailableBook()

      expect((await run('loan', book.id.value)).success).toBe(false)
      expect(await prisma.loan.count()).toBe(0)
    })

    it('should not lend a withdrawn book, even to a member', async () => {
      await actor(ADMIN_MEMBER)
      const book = await createAvailableBook()
      await prisma.book.update({
        data: {
          state: 'WITHDRAWN',
          withdrawnAt: new Date(),
          withdrawnReason: 'LOST',
        },
        where: { id: book.id.value },
      })

      expect((await run('loan', book.id.value)).success).toBe(false)
      expect(await prisma.loan.count()).toBe(0)
      expect((await prisma.book.findFirstOrThrow()).state).toBe('WITHDRAWN')
    })

    it('should reject signed-in users who are not members', async () => {
      await actor(USER)
      const book = await createAvailableBook()

      expect((await run('loan', book.id.value)).success).toBe(false)
      expect(await prisma.loan.count()).toBe(0)
    })

    it('should reject admins who are not members', async () => {
      await actor(ADMIN)
      const book = await createAvailableBook()

      expect((await run('loan', book.id.value)).success).toBe(false)
      expect(await prisma.loan.count()).toBe(0)
    })

    it.each([[MEMBER], [ADMIN_MEMBER]])(
      'should let %j borrow',
      async (roles) => {
        await actor(roles)
        const book = await createAvailableBook()

        expect((await run('loan', book.id.value)).success).toBe(true)
        expect(await prisma.loan.count()).toBe(1)
      },
    )

    it('should reject borrowing a book already on loan', async () => {
      await actor(MEMBER)
      const book = await loanedByAnotherMember()

      const response = await run('loan', book.id.value)

      expect(response.success).toBe(false)
      expect(!response.success && response.errors[0]?.message).toBe(
        'El libro ya no está disponible.',
      )
      expect(await prisma.loan.count()).toBe(1)
    })

    it.each([
      ['INSERT', 'Loan'],
      ['UPDATE', 'Book'],
    ])(
      'should change nothing if the %s on %s fails',
      async (operation, table) => {
        await actor(MEMBER)
        const book = await createAvailableBook()
        const before = await stored()
        await failOn(operation, table)

        const response = await run('loan', book.id.value)

        expect(response.success).toBe(false)
        expect(await stored()).toEqual(before)
      },
    )

    it('should open one loan when two members borrow the book at once', async () => {
      // Keeps the first loan open long enough for the second to find the book available.
      await after('INSERT', 'Loan', 'PERFORM pg_sleep(0.2)')
      const book = await createAvailableBook()
      const first = await createUser(UsersExamples.basic())
      const second = await createUser(UsersExamples.member())
      for (const { id } of [first, second]) {
        vi.mocked(me).mockResolvedValueOnce({
          id: id.value,
          roles: MEMBER,
        } as unknown as UserResponse)
      }

      const responses = await Promise.all([
        run('loan', book.id.value),
        run('loan', book.id.value),
      ])

      expect(responses.filter(({ success }) => success)).toHaveLength(1)
      expect(
        responses.flatMap((response) =>
          response.success ? [] : response.errors.map(({ message }) => message),
        ),
      ).toEqual(['El libro ya no está disponible.'])
      const { books, history, loans } = await stored()
      expect(books[0]?.state).toBe('LOANED')
      expect(loans).toHaveLength(1)
      expect(history).toEqual([])
    })
  })

  describe('return', () => {
    it.each([[MEMBER], [USER]])(
      'should let the borrower (%j) return',
      async (roles) => {
        const user = await actor(roles)
        const book = await createLoanedBook()
        await createLoan(book, user)

        expect((await run('return', book.id.value)).success).toBe(true)
        expect(await prisma.loan.count()).toBe(0)
      },
    )

    it('should reject visitors', async () => {
      vi.mocked(me).mockResolvedValue(undefined)
      const book = await loanedByAnotherMember()

      expect((await run('return', book.id.value)).success).toBe(false)
      expect(await prisma.loan.count()).toBe(1)
    })

    it.each([[MEMBER], [USER]])(
      'should reject %j returning another loan',
      async (roles) => {
        await actor(roles)
        const book = await loanedByAnotherMember()

        const response = await run('return', book.id.value)

        expect(response.success).toBe(false)
        expect(await prisma.loan.count()).toBe(1)
      },
    )

    it('should reject returning a book that is not on loan', async () => {
      await actor(MEMBER)
      const book = await createAvailableBook()

      const response = await run('return', book.id.value)

      expect(response.success).toBe(false)
      expect(!response.success && response.errors[0]?.message).toBe(
        'No se ha podido devolver el libro.',
      )
    })

    it.each([[ADMIN], [ADMIN_MEMBER]])(
      'should let admin %j return any loan',
      async (roles) => {
        await actor(roles)
        const book = await loanedByAnotherMember()

        expect((await run('return', book.id.value)).success).toBe(true)
        expect(await prisma.loan.count()).toBe(0)
      },
    )

    it('should move the loan to the history and free the book', async () => {
      const borrower = await actor(MEMBER)
      const book = await createLoanedBook()
      await createLoan(book, borrower)

      await run('return', book.id.value)

      const { books, history, loans } = await stored()
      expect(books[0]?.state).toBe('AVAILABLE')
      expect(loans).toEqual([])
      expect(history).toMatchObject([
        { bookId: book.id.value, userId: borrower.id.value },
      ])
    })

    it.each([
      ['DELETE', 'Loan'],
      ['INSERT', 'LoanRegistry'],
      ['UPDATE', 'Book'],
    ])(
      'should change nothing if the %s on %s fails',
      async (operation, table) => {
        const borrower = await actor(MEMBER)
        const book = await createLoanedBook()
        await createLoan(book, borrower)
        const before = await stored()
        await failOn(operation, table)

        const response = await run('return', book.id.value)

        expect(response.success).toBe(false)
        expect(await stored()).toEqual(before)
      },
    )
  })
})
