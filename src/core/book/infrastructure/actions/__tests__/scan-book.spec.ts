import { beforeEach, describe, expect, it, vi } from 'vitest'

import { scanBook } from '@/core/book/infrastructure/actions/scan-book'
import type { UserResponse } from '@/core/user/dto/responses/user.response'
import { me } from '@/core/user/infrastructure/actions/me'
import { container } from '@/lib/container'
import { prisma } from '@/lib/prisma/prisma'
import {
  createAvailableBook,
  createLoan,
  createLoanedBook,
  createUser,
} from '@/tests/examples/factories'
import { UsersExamples } from '@/tests/examples/users.examples'

vi.mock('server-only', () => ({}))
vi.mock('@/core/user/infrastructure/actions/me', () => ({ me: vi.fn() }))

const ISBN = '9780306406157'
const USER = ['ROLE_USER']
const MEMBER = ['ROLE_USER', 'ROLE_MEMBER']
const ADMIN = ['ROLE_USER', 'ROLE_ADMIN']

function signInAs(id: string, roles: string[]) {
  vi.mocked(me).mockResolvedValue({ id, roles } as unknown as UserResponse)
}

async function actor(roles: string[]) {
  const user = await createUser(UsersExamples.basic())
  signInAs(user.id.value, roles)

  return user
}

async function availableBook() {
  const book = await createAvailableBook()
  await prisma.book.update({
    data: { isbn: ISBN },
    where: { id: book.id.value },
  })

  return book
}

async function loanedBook(borrower: Awaited<ReturnType<typeof createUser>>) {
  const book = await createLoanedBook()
  await prisma.book.update({
    data: { isbn: ISBN },
    where: { id: book.id.value },
  })
  await createLoan(book, borrower)

  return book
}

describe('scanBook', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(container.bookLookup, 'find').mockResolvedValue({
      authors: ['Jane Doe'],
      coverUrl: 'https://example.com/cover.jpg',
      title: 'Found title',
    })
  })

  it('should reject visitors', async () => {
    vi.mocked(me).mockResolvedValue(undefined)

    expect((await scanBook(ISBN)).kind).toBe('unauthenticated')
  })

  it('should ignore codes that are not ISBNs', async () => {
    await actor(ADMIN)

    expect((await scanBook('0123456789012')).kind).toBe('invalid')
    expect((await scanBook('97812')).kind).toBe('invalid')
  })

  it('should offer an admin to register an unknown book, filled in', async () => {
    await actor(ADMIN)

    expect(await scanBook(ISBN)).toEqual({
      kind: 'register',
      prefill: {
        authors: 'Jane Doe',
        coverUrl: 'https://example.com/cover.jpg',
        isbn: ISBN,
        title: 'Found title',
      },
    })
  })

  it.each([[USER], [MEMBER]])(
    'should tell %j an unknown book is not in the catalog',
    async (roles) => {
      await actor(roles)

      expect((await scanBook(ISBN)).kind).toBe('not-in-catalog')
      expect(container.bookLookup.find).not.toHaveBeenCalled()
    },
  )

  it('should offer a member to borrow an available book', async () => {
    await actor(MEMBER)
    const book = await availableBook()

    const result = await scanBook(ISBN)

    expect(result.kind).toBe('borrow')
    expect('book' in result && result.book.id).toBe(book.id.value)
  })

  it('should give the score of the book found', async () => {
    const user = await actor(MEMBER)
    const other = await createUser(UsersExamples.member())
    const book = await availableBook()
    await prisma.review.createMany({
      data: [
        { bookId: book.id.value, score: 4, userId: user.id.value },
        { bookId: book.id.value, score: 5, userId: other.id.value },
      ],
    })

    const result = await scanBook(ISBN)

    expect('score' in result && result.score).toEqual({
      average: 4.5,
      reviews: 2,
    })
  })

  it('should give no score to a book without reviews', async () => {
    await actor(MEMBER)
    await availableBook()

    const result = await scanBook(ISBN)

    expect('score' in result && result.score).toEqual({
      average: 0,
      reviews: 0,
    })
  })

  it('should tell a non-member only members can borrow', async () => {
    await actor(USER)
    await availableBook()

    expect((await scanBook(ISBN)).kind).toBe('only-members')
  })

  it.each([[USER], [MEMBER], [ADMIN]])(
    'should offer the borrower with %j to return their own book',
    async (roles) => {
      const user = await actor(roles)
      await loanedBook(user)

      expect((await scanBook(ISBN)).kind).toBe('return')
    },
  )

  it('should offer an admin to return on behalf of the borrower', async () => {
    await actor(ADMIN)
    const borrower = await createUser(UsersExamples.member())
    await loanedBook(borrower)

    expect((await scanBook(ISBN)).kind).toBe('return-on-behalf')
  })

  it.each([[USER], [MEMBER]])(
    'should tell %j the book is already on loan',
    async (roles) => {
      await actor(roles)
      const borrower = await createUser(UsersExamples.member())
      await loanedBook(borrower)

      expect((await scanBook(ISBN)).kind).toBe('already-loaned')
    },
  )

  describe('a withdrawn book', () => {
    async function withdrawnBook() {
      const book = await createAvailableBook()
      await prisma.book.update({
        data: {
          isbn: ISBN,
          state: 'WITHDRAWN',
          withdrawnAt: new Date('2026-11-03T10:00:00Z'),
          withdrawnNote: 'Se quedó en el aula',
          withdrawnReason: 'LOST',
        },
        where: { id: book.id.value },
      })

      return book
    }

    it('should offer an admin to restore it, with its reason', async () => {
      await actor(ADMIN)
      const book = await withdrawnBook()

      const result = await scanBook(ISBN)

      expect(result.kind).toBe('withdrawn')
      expect('book' in result && result.book.id).toBe(book.id.value)
      expect('book' in result && result.book.withdrawal).toMatchObject({
        note: 'Se quedó en el aula',
        reason: 'LOST',
      })
      expect(container.bookLookup.find).not.toHaveBeenCalled()
    })

    it.each([[USER], [MEMBER]])(
      'should tell %j it is not in the catalog, as for an unknown book',
      async (roles) => {
        await actor(roles)
        await withdrawnBook()

        expect(await scanBook(ISBN)).toEqual({ kind: 'not-in-catalog' })
      },
    )
  })
})
