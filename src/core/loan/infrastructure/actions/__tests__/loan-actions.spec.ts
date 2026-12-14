import { beforeEach, describe, expect, it, vi } from 'vitest'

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

describe('loanAction', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('loan', () => {
    it('should reject visitors', async () => {
      vi.mocked(me).mockResolvedValue(undefined)
      const book = await createAvailableBook()

      expect((await run('loan', book.id.value)).success).toBe(false)
      expect(await prisma.loan.count()).toBe(0)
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
  })
})
