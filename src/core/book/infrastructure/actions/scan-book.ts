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

export type ScanResolution =
  | { kind: 'already-loaned'; book: BookResponse }
  | { kind: 'borrow'; book: BookResponse }
  | { kind: 'invalid' }
  | { kind: 'not-in-catalog' }
  | { kind: 'only-members'; book: BookResponse }
  | { kind: 'register'; prefill: ScanPrefill }
  | { kind: 'return'; book: BookResponse }
  | { kind: 'return-on-behalf'; book: BookResponse }
  | { kind: 'unauthenticated' }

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

  if (!book.loan) {
    return user.roles.includes('ROLE_MEMBER')
      ? { book, kind: 'borrow' }
      : { book, kind: 'only-members' }
  }

  if (book.loan.user?.id === user.id) {
    return { book, kind: 'return' }
  }

  return isAdmin
    ? { book, kind: 'return-on-behalf' }
    : { book, kind: 'already-loaned' }
}
