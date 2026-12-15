import { ulid } from 'ulid'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { findBook } from '@/core/book/infrastructure/actions/find-book'
import { getHistoricalLoans } from '@/core/loan/infrastructure/actions/get-historical-loans'
import type { UserResponse } from '@/core/user/dto/responses/user.response'
import { me } from '@/core/user/infrastructure/actions/me'
import { prisma } from '@/lib/prisma/prisma'
import { createAvailableBook, createUser } from '@/tests/examples/factories'
import { UsersExamples } from '@/tests/examples/users.examples'

vi.mock('server-only', () => ({}))
vi.mock('@/core/user/infrastructure/actions/me', () => ({ me: vi.fn() }))
vi.mock('next/cache', () => ({
  unstable_cache:
    <A extends unknown[]>(fn: (...args: A) => Promise<unknown>) =>
    (...args: A) =>
      fn(...args),
}))

function signInAs(id: string, roles = ['ROLE_USER']) {
  vi.mocked(me).mockResolvedValue({
    id,
    roles,
  } as unknown as UserResponse)
}

describe('book page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(me).mockResolvedValue(undefined)
  })

  it('should find no book for an id that does not exist', async () => {
    await expect(findBook(ulid())).resolves.toBeUndefined()
  })

  it('should give the past loans newest first', async () => {
    const book = await createAvailableBook()
    const borrower = await createUser(UsersExamples.member())
    const loan = (startsAt: string, finishedAt: string) =>
      prisma.loanRegistry.create({
        data: {
          bookId: book.id.value,
          finishedAt: new Date(finishedAt),
          startsAt: new Date(startsAt),
          userId: borrower.id.value,
        },
      })
    const middle = await loan('2026-03-01', '2026-03-20')
    const newest = await loan('2026-05-12', '2026-06-30')
    const oldest = await loan('2025-10-20', '2025-12-11')
    signInAs(borrower.id.value)

    const history = await getHistoricalLoans(book.id.value)

    expect(history.map(({ id }) => id)).toEqual([
      newest.id,
      middle.id,
      oldest.id,
    ])
  })

  it('shows a past borrower without a name by their email', async () => {
    const book = await createAvailableBook()
    const borrower = await prisma.user.create({
      data: { email: 'noname@example.org', name: null },
    })
    await prisma.loanRegistry.create({
      data: {
        bookId: book.id.value,
        finishedAt: new Date('2026-03-20'),
        startsAt: new Date('2026-03-01'),
        userId: borrower.id,
      },
    })
    signInAs(borrower.id)

    const [loan] = await getHistoricalLoans(book.id.value)

    expect(loan?.user?.name).toBe('noname@example.org')
  })

  describe('a withdrawn book', () => {
    const id = ulid()

    beforeEach(async () => {
      await prisma.book.create({
        data: {
          authors: ['Jane Doe'],
          id,
          state: 'WITHDRAWN',
          title: 'Lost one',
          withdrawnAt: new Date('2026-11-03T10:00:00Z'),
          withdrawnReason: 'DAMAGED',
        },
      })
    })

    it.each([
      ['a visitor', undefined],
      ['a user', ['ROLE_USER']],
      ['a member', ['ROLE_USER', 'ROLE_MEMBER']],
    ])('is not found by %s', async (_who, roles) => {
      if (roles) signInAs('someone', roles)

      await expect(findBook(id)).resolves.toBeUndefined()
    })

    it('is found by an admin, with its withdrawal', async () => {
      signInAs('admin', ['ROLE_USER', 'ROLE_ADMIN'])

      expect(await findBook(id)).toMatchObject({
        title: 'Lost one',
        withdrawal: {
          at: new Date('2026-11-03T10:00:00Z'),
          reason: 'DAMAGED',
        },
      })
    })
  })
})
