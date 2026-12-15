import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  type ManagementBooksRequest,
  parseManagementBooksRequest,
} from '@/core/book/dto/requests/management-books.request'
import { findManagementBooks } from '@/core/book/infrastructure/actions/find-management-books'
import type { UserResponse } from '@/core/user/dto/responses/user.response'
import { me } from '@/core/user/infrastructure/actions/me'
import { prisma } from '@/lib/prisma/prisma'

vi.mock('server-only', () => ({}))
vi.mock('@/core/user/infrastructure/actions/me', () => ({ me: vi.fn() }))

const request = (
  patch: Partial<ManagementBooksRequest> = {},
): ManagementBooksRequest => ({ ...parseManagementBooksRequest({}), ...patch })

let counter = 0

async function user(name: string) {
  counter += 1

  return prisma.user.create({
    data: {
      email: `person${counter}@example.org`,
      id: `user-${counter}`,
      name,
    },
  })
}

async function book(
  title: string,
  extra: {
    authors?: string[]
    borrower?: string
    isbn?: string
    withdrawn?: boolean
  } = {},
) {
  counter += 1
  const created = await prisma.book.create({
    data: {
      authors: extra.authors ?? ['Jane Doe'],
      id: `book-${counter}`,
      isbn: extra.isbn,
      state: extra.borrower
        ? 'LOANED'
        : extra.withdrawn
          ? 'WITHDRAWN'
          : 'AVAILABLE',
      title,
      ...(extra.withdrawn
        ? {
            withdrawnAt: new Date('2026-11-03T10:00:00Z'),
            withdrawnNote: 'Se quedó en el aula',
            withdrawnReason: 'LOST',
          }
        : {}),
    },
  })
  if (extra.borrower) {
    await prisma.loan.create({
      data: { bookId: created.id, userId: extra.borrower },
    })
  }

  return created
}

const signInAs = (roles: string[]) =>
  vi
    .mocked(me)
    .mockResolvedValue({ id: 'me', roles } as unknown as UserResponse)

const titles = async (patch?: Partial<ManagementBooksRequest>) =>
  (await findManagementBooks(request(patch)))?.books.map((b) => b.title)

describe('findManagementBooks', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    signInAs(['ROLE_USER', 'ROLE_ADMIN'])
  })

  describe('permissions', () => {
    it.each([
      ['a visitor', undefined],
      ['a user', ['ROLE_USER']],
      ['a member', ['ROLE_USER', 'ROLE_MEMBER']],
    ])('gives nothing to %s', async (_who, roles) => {
      await book('Secret')
      if (roles) signInAs(roles)
      else vi.mocked(me).mockResolvedValue(undefined)

      expect(await findManagementBooks(request())).toBeUndefined()
    })
  })

  it('gives each book with its ISBN, borrower and score', async () => {
    const borrower = await user('Marta Cabello')
    const lent = await book('Lent', {
      borrower: borrower.id,
      isbn: '9780132350884',
    })
    await prisma.review.create({
      data: { bookId: lent.id, score: 4, userId: borrower.id },
    })

    const result = await findManagementBooks(request())

    expect(result?.books[0]).toMatchObject({
      isbn: '9780132350884',
      loan: { user: { name: 'Marta Cabello' } },
      reviews: 1,
      score: 4,
      title: 'Lent',
    })
  })

  describe('search and filters', () => {
    it('searches the title, the authors and the ISBN, with or without hyphens', async () => {
      await book('Código limpio', { authors: ['Mariano Anaya'] })
      await book('Refactoring', {
        authors: ['Martin Fowler'],
        isbn: '9780201485677',
      })

      expect(await titles({ query: 'CODIGO' })).toEqual(['Código limpio'])
      expect(await titles({ query: 'fowler' })).toEqual(['Refactoring'])
      expect(await titles({ query: '978-0-201' })).toEqual(['Refactoring'])
    })

    it('filters available and on loan, and counts them with the search', async () => {
      const borrower = await user('Marta')
      await book('Lent one', { borrower: borrower.id })
      await book('Free one')
      await book('Other')

      expect(await titles({ state: 'free' })).toEqual(['Free one', 'Other'])
      expect(await titles({ state: 'lent' })).toEqual(['Lent one'])
      const result = await findManagementBooks(request({ query: 'one' }))
      expect(result?.counts).toEqual({ all: 2, free: 1, lent: 1, withdrawn: 0 })
      expect(result?.library).toEqual({ books: 3, lent: 1, withdrawn: 0 })
    })

    it('shows withdrawn books, with their own filter and count', async () => {
      await book('Lost one', { withdrawn: true })
      await book('Free one')
      await book('Other')

      expect(await titles()).toEqual(['Free one', 'Lost one', 'Other'])
      expect(await titles({ state: 'free' })).toEqual(['Free one', 'Other'])
      expect(await titles({ state: 'withdrawn' })).toEqual(['Lost one'])
      const result = await findManagementBooks(request({ query: 'one' }))
      expect(result?.counts).toEqual({ all: 2, free: 1, lent: 0, withdrawn: 1 })
      expect(result?.library).toEqual({ books: 3, lent: 0, withdrawn: 1 })
      expect(result?.books[1]?.withdrawal).toEqual({
        at: new Date('2026-11-03T10:00:00Z'),
        note: 'Se quedó en el aula',
        reason: 'LOST',
      })
    })
  })

  describe('pages', () => {
    beforeEach(async () => {
      for (let n = 10; n < 35; n++) await book(`Book ${n}`)
    })

    it('gives 20 books a page, in order of title', async () => {
      const first = await findManagementBooks(request())
      const second = await findManagementBooks(request({ page: 2 }))

      expect(first?.books).toHaveLength(20)
      expect(first?.books[0]?.title).toBe('Book 10')
      expect(first?.total).toBe(25)
      expect(second?.books.map((b) => b.title)).toEqual([
        'Book 30',
        'Book 31',
        'Book 32',
        'Book 33',
        'Book 34',
      ])
    })

    it('gives the last page to a request that goes past it', async () => {
      const result = await findManagementBooks(request({ page: 9 }))

      expect(result?.page).toBe(2)
      expect(result?.books).toHaveLength(5)
    })
  })
})

describe('parseManagementBooksRequest', () => {
  it('falls back to the defaults for what it does not know', () => {
    expect(parseManagementBooksRequest({ page: '-3', state: 'mine' })).toEqual({
      page: 1,
      query: '',
      state: 'all',
    })
  })

  it('reads the address', () => {
    expect(
      parseManagementBooksRequest({
        page: '2',
        query: ' perl ',
        state: 'lent',
      }),
    ).toEqual({ page: 2, query: 'perl', state: 'lent' })
    expect(parseManagementBooksRequest({ state: 'withdrawn' }).state).toBe(
      'withdrawn',
    )
  })
})
