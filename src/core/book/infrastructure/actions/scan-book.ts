'use server'

import type { BookResponse } from '@/core/book/dto/responses/book.response'
import { Isbn } from '@/core/common/domain/value-objects/isbn'
import { me } from '@/core/user/infrastructure/actions/me'
import { container } from '@/lib/container'

export interface ScanPrefill {
  authors: string
  coverUrl: string
  isbn: string
  title: string
}

export interface ScanScore {
  average: number
  reviews: number
}

type Found<K extends string> = { book: BookResponse; kind: K; score: ScanScore }

export type ScanResolution =
  | Found<'already-loaned'>
  | Found<'borrow'>
  | { kind: 'invalid' }
  | { kind: 'not-in-catalog' }
  | Found<'only-members'>
  | { kind: 'register'; prefill: ScanPrefill }
  | Found<'return'>
  | Found<'return-on-behalf'>
  | { kind: 'unauthenticated' }
  | Found<'withdrawn'>

async function scoreOf(bookId: string): Promise<ScanScore> {
  const stats = await container.getReviewsStats.with(bookId)
  const reviews = stats.reduce((total, { reviews }) => total + reviews, 0)
  const points = stats.reduce(
    (total, { reviews, score }) => total + reviews * score,
    0,
  )

  return { average: reviews > 0 ? points / reviews : 0, reviews }
}

function parseIsbn(code: string): Isbn | undefined {
  try {
    return Isbn.create(code)
  } catch {
    return undefined
  }
}

export async function scanBook(code: string): Promise<ScanResolution> {
  const user = await me()

  if (!user?.id) {
    return { kind: 'unauthenticated' }
  }

  const isbn = parseIsbn(code)

  if (!isbn) {
    return { kind: 'invalid' }
  }

  const isAdmin = user.roles.includes('ROLE_ADMIN')
  const bookId = await container.findBookIdByIsbn.with(isbn.value)

  if (!bookId) {
    if (!isAdmin) {
      return { kind: 'not-in-catalog' }
    }

    const found = await container.bookLookup.find(isbn)

    return {
      kind: 'register',
      prefill: {
        authors: found.authors?.join(', ') ?? '',
        coverUrl: found.coverUrl ?? '',
        isbn: isbn.value,
        title: found.title ?? '',
      },
    }
  }

  const book = await container.findBook.with(bookId)

  if (book.withdrawal) {
    // Only admins can tell a withdrawn book from one that never existed
    return isAdmin
      ? { book, kind: 'withdrawn', score: await scoreOf(bookId) }
      : { kind: 'not-in-catalog' }
  }

  const found = { book, score: await scoreOf(bookId) }

  if (!book.loan) {
    return user.roles.includes('ROLE_MEMBER')
      ? { ...found, kind: 'borrow' }
      : { ...found, kind: 'only-members' }
  }

  if (book.loan.user?.id === user.id) {
    return { ...found, kind: 'return' }
  }

  return isAdmin
    ? { ...found, kind: 'return-on-behalf' }
    : { ...found, kind: 'already-loaned' }
}
