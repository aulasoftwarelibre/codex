import { beforeEach, describe, expect, it, vi } from 'vitest'
import { parseCatalogRequest } from '@/core/book/dto/requests/catalog.request'
import { findBook } from '@/core/book/infrastructure/actions/find-book'
import { findCatalog } from '@/core/book/infrastructure/actions/find-catalog'
import { getHistoricalLoans } from '@/core/loan/infrastructure/actions/get-historical-loans'
import type { UserResponse } from '@/core/user/dto/responses/user.response'
import { me } from '@/core/user/infrastructure/actions/me'
import { prisma } from '@/lib/prisma/prisma'
import {
  createLoan,
  createLoanedBook,
  createUser,
} from '@/tests/examples/factories'
import { UsersExamples } from '@/tests/examples/users.examples'

vi.mock('server-only', () => ({}))
vi.mock('@/core/user/infrastructure/actions/me', () => ({ me: vi.fn() }))
const memo = vi.hoisted(() => new Map<string, Promise<unknown>>())

vi.mock('next/cache', () => {
  return {
    unstable_cache:
      <A extends unknown[]>(
        fn: (...args: A) => Promise<unknown>,
        keys: string[],
      ) =>
      (...args: A) => {
        const key = JSON.stringify([keys, args])
        if (!memo.has(key)) {
          memo.set(key, fn(...args))
        }

        return memo.get(key)
      },
  }
})
vi.mock('next/dist/server/web/spec-extension/unstable-cache', async () => {
  const cache = await import('next/cache')

  return { unstable_cache: cache.unstable_cache }
})

const BORROWER_NAME = 'Member User'

async function setup() {
  const book = await createLoanedBook()
  const borrower = await createUser(UsersExamples.member())
  await createLoan(book, borrower)
  await prisma.loanRegistry.create({
    data: {
      bookId: book.id.value,
      finishedAt: new Date(),
      startsAt: new Date(),
      userId: borrower.id.value,
    },
  })

  return { book, borrower }
}

function signInAs(id: string) {
  vi.mocked(me).mockResolvedValue({
    id,
    roles: ['ROLE_USER'],
  } as unknown as UserResponse)
}

describe('borrower privacy', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    memo.clear()
    vi.mocked(me).mockResolvedValue(undefined)
  })

  it('should leave the borrower out of a book sent to a visitor', async () => {
    const { book, borrower } = await setup()

    const result = await findBook(book.id.value)
    const json = JSON.stringify(result)

    expect(result?.loan?.startsAt).toBeDefined()
    expect(json).not.toContain(BORROWER_NAME)
    expect(json).not.toContain(borrower.id.value)
    expect(json).not.toContain('gravatar')
  })

  it('should leave the borrower out of the catalog and search for a visitor', async () => {
    const { book, borrower } = await setup()

    const catalog = JSON.stringify(await findCatalog(parseCatalogRequest({})))
    const search = JSON.stringify(
      await findCatalog(parseCatalogRequest({ query: 'book' })),
    )

    expect(catalog).toContain(book.id.value)
    for (const json of [catalog, search]) {
      expect(json).not.toContain(BORROWER_NAME)
      expect(json).not.toContain(borrower.id.value)
    }
  })

  it('should give visitors no loan history', async () => {
    const { book } = await setup()

    expect(await getHistoricalLoans(book.id.value)).toEqual([])
  })

  it('should show a signed-in user the borrower and the history', async () => {
    const { book, borrower } = await setup()
    signInAs(borrower.id.value)

    expect((await findBook(book.id.value))?.loan?.user?.name).toBe(
      BORROWER_NAME,
    )
    expect(
      (await findCatalog(parseCatalogRequest({}))).books.find(
        (b) => b.id === book.id.value,
      )?.loan?.user?.id,
    ).toBe(borrower.id.value)
    expect(await getHistoricalLoans(book.id.value)).toHaveLength(1)
  })

  it('should not serve a visitor what was cached for a user', async () => {
    const { book, borrower } = await setup()
    signInAs(borrower.id.value)
    await findBook(book.id.value)
    await findCatalog(parseCatalogRequest({}))
    await getHistoricalLoans(book.id.value)

    vi.mocked(me).mockResolvedValue(undefined)

    expect(JSON.stringify(await findBook(book.id.value))).not.toContain(
      BORROWER_NAME,
    )
    expect(
      JSON.stringify(await findCatalog(parseCatalogRequest({}))),
    ).not.toContain(BORROWER_NAME)
    expect(await getHistoricalLoans(book.id.value)).toEqual([])
  })
})
