import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  type CatalogRequest,
  parseCatalogRequest,
} from '@/core/book/dto/requests/catalog.request'
import { findCatalog } from '@/core/book/infrastructure/actions/find-catalog'
import type { UserResponse } from '@/core/user/dto/responses/user.response'
import { me } from '@/core/user/infrastructure/actions/me'
import { prisma } from '@/lib/prisma/prisma'

vi.mock('server-only', () => ({}))
vi.mock('@/core/user/infrastructure/actions/me', () => ({ me: vi.fn() }))

const request = (patch: Partial<CatalogRequest> = {}): CatalogRequest => ({
  ...parseCatalogRequest({}),
  ...patch,
})

let counter = 0

async function user(name: string) {
  counter += 1

  return prisma.user.create({
    data: {
      email: `${name.toLowerCase().replaceAll(' ', '.')}${counter}@example.org`,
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
        ? { withdrawnAt: new Date(), withdrawnReason: 'LOST' }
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

async function review(bookId: string, scores: number[]) {
  for (const score of scores) {
    await prisma.review.create({
      data: { bookId, score, userId: (await user('Reviewer')).id },
    })
  }
}

function signInAs(id: string, roles = ['ROLE_USER', 'ROLE_MEMBER']) {
  vi.mocked(me).mockResolvedValue({ id, roles } as unknown as UserResponse)
}

const titles = async (patch?: Partial<CatalogRequest>) =>
  (await findCatalog(request(patch))).books.map((b) => b.title)

describe('findCatalog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(me).mockResolvedValue(undefined)
  })

  describe('search', () => {
    it('ignores accents and capitals and needs every word', async () => {
      await book('Código limpio', { authors: ['Mariano Anaya'] })
      await book('Clean Code', { authors: ['Robert Martin'] })

      expect(await titles({ query: 'CODIGO anaya' })).toEqual(['Código limpio'])
      expect(await titles({ query: 'code anaya' })).toEqual([])
    })

    it('matches any part of the title, the authors and the ISBN', async () => {
      await book('Refactoring', {
        authors: ['Martin Fowler'],
        isbn: '9780201485677',
      })
      await book('Other')

      expect(await titles({ query: 'factor' })).toEqual(['Refactoring'])
      expect(await titles({ query: 'fowl' })).toEqual(['Refactoring'])
      expect(await titles({ query: '978-0-201' })).toEqual(['Refactoring'])
      expect(await titles({ query: '0201485677' })).toEqual(['Refactoring'])
    })

    it('keeps the hyphens of a word that is not an ISBN', async () => {
      await book('The Mythical Man-Month', { authors: ['Frederick Brooks'] })
      await book('Manmonth')

      expect(await titles({ query: 'man-month' })).toEqual([
        'The Mythical Man-Month',
      ])
    })

    it('takes a search with symbols as plain text', async () => {
      await book('100% Python')
      await book('1000 Python')

      expect(await titles({ query: '100%' })).toEqual(['100% Python'])
    })
  })

  describe('scores', () => {
    it('rounds the average to one decimal and counts the reviews', async () => {
      const a = await book('A')
      await book('B')
      await review(a.id, [4, 4, 5, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4])

      const { books } = await findCatalog(request({ sort: 'title' }))

      expect(books[0]).toMatchObject({ reviews: 14, score: 4.1 })
      expect(books[1]?.reviews).toBe(0)
      expect(books[1]?.score).toBeUndefined()
    })

    it('filters by the rounded average and leaves books without reviews', async () => {
      const a = await book('A')
      const b = await book('B')
      await book('C')
      await review(a.id, [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 5]) // 4.07
      await review(b.id, [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4]) // 4.0
      const c = await book('D')
      await review(c.id, [4, 5]) // 4.5

      expect(await titles({ score: 'any' })).toHaveLength(4)
      expect([...(await titles({ score: '4' }))].sort()).toEqual([
        'A',
        'B',
        'D',
      ])
      expect(await titles({ score: '4.5' })).toEqual(['D'])
    })

    it('gives each filter the books it would leave', async () => {
      const a = await book('A')
      await book('B')
      await review(a.id, [5])

      const { counts } = await findCatalog(request())

      expect(counts.score).toEqual({ '4': 1, '4.5': 1, any: 2 })
    })
  })

  describe('state', () => {
    it('filters available and on loan, counting with search and score', async () => {
      const borrower = await user('Marta')
      const lent = await book('Lent one', { borrower: borrower.id })
      await book('Free one')
      await book('Other free')
      await review(lent.id, [5])

      expect(await titles({ state: 'free' })).toEqual([
        'Free one',
        'Other free',
      ])
      expect(await titles({ state: 'lent' })).toEqual(['Lent one'])
      const { counts } = await findCatalog(request({ query: 'one' }))
      expect(counts.state).toEqual({ all: 2, free: 1, lent: 1, mine: 0 })
      const rated = await findCatalog(request({ score: '4' }))
      expect(rated.counts.state).toEqual({ all: 1, free: 0, lent: 1, mine: 0 })
    })

    it('gives the books of the signed-in user in mine, whatever the filters', async () => {
      const me1 = await user('Marta')
      const other = await user('Luis')
      await book('Mine', { borrower: me1.id })
      await book('Theirs', { borrower: other.id })
      signInAs(me1.id)

      expect(await titles({ state: 'mine' })).toEqual(['Mine'])
      const result = await findCatalog(request({ query: 'theirs' }))
      expect(result.mine.map((b) => b.title)).toEqual(['Mine'])
      expect(result.counts.state.mine).toBe(0)
    })

    it('counts the available books of the whole library', async () => {
      await book('A')
      await book('B')
      const borrower = await user('Marta')
      await book('C', { borrower: borrower.id })

      expect((await findCatalog(request({ query: 'c' }))).available).toBe(2)
    })
  })

  describe('sort and paging', () => {
    it('sorts by title, author, score and reviews', async () => {
      const a = await book('B title', { authors: ['Zed'] })
      const b = await book('A title', { authors: ['Yan'] })
      await book('C title', { authors: ['Xia'] })
      await review(a.id, [5])
      await review(b.id, [3, 3])

      expect(await titles({ sort: 'title' })).toEqual([
        'A title',
        'B title',
        'C title',
      ])
      expect(await titles({ sort: 'author' })).toEqual([
        'C title',
        'A title',
        'B title',
      ])
      expect(await titles({ sort: 'score' })).toEqual([
        'B title',
        'A title',
        'C title',
      ])
      expect(await titles({ sort: 'reviews' })).toEqual([
        'A title',
        'B title',
        'C title',
      ])
    })

    it('sorts ignoring accents and capitals', async () => {
      await book('Zorro', { authors: ['zoe'] })
      await book('Ábaco', { authors: ['Ángel'] })
      await book('bosque', { authors: ['Beatriz'] })

      expect(await titles({ sort: 'title' })).toEqual([
        'Ábaco',
        'bosque',
        'Zorro',
      ])
      expect(await titles({ sort: 'author' })).toEqual([
        'Ábaco',
        'bosque',
        'Zorro',
      ])
    })

    it('shows as many books as asked and says how many there are', async () => {
      for (const n of [1, 2, 3, 4, 5]) await book(`Book ${n}`)

      const result = await findCatalog(request({ shown: 2 }))

      expect(result.books).toHaveLength(2)
      expect(result.total).toBe(5)
    })
  })

  describe('borrowers', () => {
    it('leaves the borrower out for a visitor but keeps the date', async () => {
      const borrower = await user('Marta Cabello')
      await book('Lent', { borrower: borrower.id })

      const result = await findCatalog(request())
      const json = JSON.stringify(result)

      expect(result.books[0]?.loan?.startsAt).toBeDefined()
      expect(json).not.toContain('Marta')
      expect(json).not.toContain(borrower.id)
    })

    it('shows the borrower to a signed-in user', async () => {
      const borrower = await user('Marta Cabello')
      await book('Lent', { borrower: borrower.id })
      signInAs(borrower.id)

      expect((await findCatalog(request())).books[0]?.loan?.user?.name).toBe(
        'Marta Cabello',
      )
    })

    it('shows a borrower without a name by their email', async () => {
      const borrower = await prisma.user.create({
        data: { email: 'noname@example.org', id: 'user-noname', name: null },
      })
      await book('Lent', { borrower: borrower.id })
      signInAs((await user('Other')).id)

      expect((await findCatalog(request())).books[0]?.loan?.user?.name).toBe(
        'noname@example.org',
      )
    })

    it('gives a book without cover no image, to draw it', async () => {
      await book('No cover')

      expect((await findCatalog(request())).books[0]?.image).toBeUndefined()
    })
  })
})

describe('withdrawn books', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    signInAs('admin', ['ROLE_USER', 'ROLE_ADMIN'])
  })

  it('leaves them out of the catalog, its search and its counts', async () => {
    await book('Lost code', { isbn: '9780132350884', withdrawn: true })
    await book('Kept code')

    expect(await titles()).toEqual(['Kept code'])
    expect(await titles({ query: 'lost' })).toEqual([])
    expect(await titles({ query: '9780132350884' })).toEqual([])
    const result = await findCatalog(request())
    expect(result.total).toBe(1)
    expect(result.available).toBe(1)
    expect(result.counts.state).toEqual({ all: 1, free: 1, lent: 0, mine: 0 })
    expect(result.counts.score.any).toBe(1)
  })
})

describe('parseCatalogRequest', () => {
  it('falls back to the defaults for what it does not know', () => {
    expect(
      parseCatalogRequest({ score: '9', shown: '-4', sort: 'x', state: 'y' }),
    ).toEqual({
      query: '',
      score: 'any',
      shown: 12,
      sort: 'title',
      state: 'all',
    })
  })

  it('keeps the number of shown books within bounds', () => {
    expect(parseCatalogRequest({ shown: '99999999999999999999' }).shown).toBe(
      1000,
    )
    expect(parseCatalogRequest({ shown: '5000' }).shown).toBe(1000)
  })

  it('reads the address', () => {
    expect(
      parseCatalogRequest({
        query: ' perl ',
        score: '4.5',
        shown: '24',
        sort: 'reviews',
        state: 'mine',
      }),
    ).toEqual({
      query: 'perl',
      score: '4.5',
      shown: 24,
      sort: 'reviews',
      state: 'mine',
    })
  })
})
