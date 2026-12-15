import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  findLendableBook,
  findLendableBooks,
  findLendableMembers,
  lendBook,
} from '@/core/loan/infrastructure/actions/lend-book'
import type { UserResponse } from '@/core/user/dto/responses/user.response'
import { me } from '@/core/user/infrastructure/actions/me'
import { prisma } from '@/lib/prisma/prisma'
import { FormResponse } from '@/lib/zod/form-response'
import {
  createAvailableBook,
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

function signInAs(id: string, roles: string[]) {
  vi.mocked(me).mockResolvedValue({ id, roles } as unknown as UserResponse)
}

function run(bookId: string, userId: string) {
  const data = new FormData()
  data.append('bookId', bookId)
  data.append('userId', userId)

  return lendBook(FormResponse.initialState({ bookId, userId }), data)
}

async function admin() {
  const user = await createUser(UsersExamples.basic())
  signInAs(user.id.value, ADMIN)

  return user
}

const message = (response: FormResponse<unknown>) =>
  response.success ? undefined : response.errors[0]?.message

describe('lendBook', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(async () => {
    await prisma.$executeRaw`DROP FUNCTION IF EXISTS interfere CASCADE`
  })

  it('should open a loan that belongs to the member', async () => {
    await admin()
    const member = await createUser(UsersExamples.member())
    const book = await createAvailableBook()

    const response = await run(book.id.value, member.id.value)

    expect(response.success).toBe(true)
    expect(await prisma.loan.findMany()).toMatchObject([
      { bookId: book.id.value, userId: member.id.value },
    ])
    expect(
      (await prisma.book.findUniqueOrThrow({ where: { id: book.id.value } }))
        .state,
    ).toBe('LOANED')
  })

  it('should not need the admin to be a member', async () => {
    const actor = await admin()
    const member = await createUser(UsersExamples.member())
    const book = await createAvailableBook()

    await run(book.id.value, member.id.value)

    expect((await prisma.loan.findFirstOrThrow()).userId).not.toBe(
      actor.id.value,
    )
  })

  it.each([[undefined], [USER], [MEMBER]])(
    'should reject whoever is not an admin (%j)',
    async (roles) => {
      const actor = await createUser(UsersExamples.basic())
      if (roles) signInAs(actor.id.value, roles)
      else vi.mocked(me).mockResolvedValue(undefined)
      const member = await createUser(UsersExamples.member())
      const book = await createAvailableBook()

      const response = await run(book.id.value, member.id.value)

      expect(response.success).toBe(false)
      expect(await prisma.loan.count()).toBe(0)
    },
  )

  it('should reject a borrower who is not a member', async () => {
    await admin()
    const stranger = await prisma.user.create({
      data: { email: 'stranger@example.org', name: 'Stranger' },
    })
    const book = await createAvailableBook()

    const response = await run(book.id.value, stranger.id)

    expect(message(response)).toBe('Solo se puede prestar a un socio.')
    expect(await prisma.loan.count()).toBe(0)
  })

  it('should reject a borrower that does not exist', async () => {
    await admin()
    const book = await createAvailableBook()

    const response = await run(book.id.value, 'nobody')

    expect(message(response)).toBe('Solo se puede prestar a un socio.')
    expect(await prisma.loan.count()).toBe(0)
  })

  it('should reject a book already on loan', async () => {
    await admin()
    const member = await createUser(UsersExamples.member())
    const book = await createLoanedBook()
    const holder = await prisma.user.create({
      data: { email: 'holder@example.org', name: 'Holder' },
    })
    await prisma.loan.create({
      data: { bookId: book.id.value, userId: holder.id },
    })

    const response = await run(book.id.value, member.id.value)

    expect(message(response)).toBe('El libro ya no está disponible.')
    expect(await prisma.loan.count()).toBe(1)
  })

  it('should reject a withdrawn book', async () => {
    await admin()
    const member = await createUser(UsersExamples.member())
    const book = await createAvailableBook()
    await prisma.book.update({
      data: {
        state: 'WITHDRAWN',
        withdrawnAt: new Date(),
        withdrawnReason: 'LOST',
      },
      where: { id: book.id.value },
    })

    const response = await run(book.id.value, member.id.value)

    expect(response.success).toBe(false)
    expect(await prisma.loan.count()).toBe(0)
  })

  it('should change nothing if the loan cannot be saved', async () => {
    await admin()
    const member = await createUser(UsersExamples.member())
    const book = await createAvailableBook()
    await prisma.$executeRawUnsafe(`
      CREATE FUNCTION interfere() RETURNS trigger LANGUAGE plpgsql
      AS $$ BEGIN RAISE EXCEPTION 'write failed'; RETURN NULL; END $$`)
    await prisma.$executeRawUnsafe(`
      CREATE TRIGGER interfere AFTER INSERT ON "Loan"
      FOR EACH ROW EXECUTE FUNCTION interfere()`)

    const response = await run(book.id.value, member.id.value)

    expect(response.success).toBe(false)
    expect(
      (await prisma.book.findUniqueOrThrow({ where: { id: book.id.value } }))
        .state,
    ).toBe('AVAILABLE')
  })

  it('should let the member return it afterwards', async () => {
    await admin()
    const member = await createUser(UsersExamples.member())
    const book = await createAvailableBook()
    await run(book.id.value, member.id.value)

    const { loanAction } = await import(
      '@/core/loan/infrastructure/actions/loan-actions'
    )
    signInAs(member.id.value, MEMBER)
    const data = new FormData()
    data.append('action', 'return')
    data.append('bookId', book.id.value)
    const response = await loanAction(
      FormResponse.initialState({ action: 'return', bookId: book.id.value }),
      data,
    )

    expect(response.success).toBe(true)
    expect(await prisma.loanRegistry.findMany()).toMatchObject([
      { bookId: book.id.value, userId: member.id.value },
    ])
  })
})

describe('what an admin picks from', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should offer only available books, found by any word, ignoring accents', async () => {
    await admin()
    await prisma.book.createMany({
      data: [
        { authors: ['Gabriel García Márquez'], id: 'b1', title: 'Cien años' },
        { authors: ['Gabriel García Márquez'], id: 'b2', title: 'El coronel' },
        {
          authors: ['Gabriel García Márquez'],
          id: 'b3',
          state: 'LOANED',
          title: 'Crónica',
        },
        { authors: ['Jane Doe'], id: 'b4', title: 'Otro' },
      ],
    })

    const found = await findLendableBooks('garcia marquez')

    expect(found.map(({ id }) => id)).toEqual(['b1', 'b2'])
    expect(await findLendableBook('b3')).toBeUndefined()
    expect((await findLendableBook('b1'))?.title).toBe('Cien años')
  })

  it('should offer only members', async () => {
    await admin()
    const member = await createUser(UsersExamples.member())
    await prisma.user.create({
      data: { email: 'stranger@example.org', name: 'Stranger' },
    })

    const members = await findLendableMembers()

    expect(members.map(({ id }) => id)).toEqual([member.id.value])
  })

  it.each([[undefined], [USER], [MEMBER]])(
    'should give nothing to whoever is not an admin (%j)',
    async (roles) => {
      const actor = await createUser(UsersExamples.basic())
      if (roles) signInAs(actor.id.value, roles)
      else vi.mocked(me).mockResolvedValue(undefined)
      await createUser(UsersExamples.member())
      await createAvailableBook()

      expect(await findLendableBooks('')).toEqual([])
      expect(await findLendableMembers()).toEqual([])
    },
  )
})
