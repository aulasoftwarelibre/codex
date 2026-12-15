import type { DeepReadonly } from 'ts-essentials'

import type { BookType } from '@/core/book/infrastructure/persistence/book.type'
import { gravatar } from '@/lib/utils/gravatar'

type BookResponse = DeepReadonly<{
  authors: string[]
  id: string
  image: string
  isbn?: string
  loan?: {
    id: string
    startsAt: Date
    user?: {
      id: string
      image: string
      name: string
    }
  }
  title: string
}>

const GENERIC_COVER = '/images/book.jpeg'

/** Its own cover, or nothing if a cover has to be drawn. */
function coverOf(book: BookResponse): string | undefined {
  return book.image === GENERIC_COVER ? undefined : book.image
}

const BookResponse = {
  fromType: (book: BookType): BookResponse => {
    return {
      authors: book.authors,
      id: book.id,
      image: book.cover
        ? `/api/books/${book.id}/cover?v=${book.cover.updatedAt.getTime()}`
        : GENERIC_COVER,
      ...(book.isbn ? { isbn: book.isbn } : {}),
      title: book.title,
      ...(book?.loan
        ? {
            loan: {
              id: book.loan.id,
              startsAt: book.loan.startsAt,
              user: {
                id: book.loan.user.id,
                image: book.loan.user.image || gravatar(book.loan.user.email),
                name: book.loan.user.name,
              },
            },
          }
        : {}),
    } as BookResponse
  },
  withoutBorrower: (book: BookResponse): BookResponse => {
    if (!book.loan) {
      return book
    }

    const { user: _user, ...loan } = book.loan

    return { ...book, loan }
  },
}

export { BookResponse, coverOf }
