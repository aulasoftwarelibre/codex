import { ulid } from 'ulid'

import { BookState } from '@/core/book/domain/model/book.entity'
import { BookDataMapper } from '@/core/book/infrastructure/persistence/book.data-mapper'
import { gravatar } from '@/lib/utils/gravatar'

export const BooksExamples = {
  available: () =>
    BookDataMapper.toAvailableBook({
      authors: ['Jane Doe'],
      id: ulid(),
      isbn: null,
      cover: null,
      loan: null,
      state: BookState.AVAILABLE,
      title: 'A book',
      version: 0,
      withdrawnAt: null,
      withdrawnNote: null,
      withdrawnReason: null,
    }),
  loaned: () =>
    BookDataMapper.toLoanedBook({
      authors: ['Jane Doe'],
      id: ulid(),
      isbn: null,
      cover: null,
      loan: {
        bookId: ulid(),
        id: ulid(),
        startsAt: new Date(),
        user: {
          email: 'test@example.com',
          emailVerified: false,
          id: ulid(),
          image: gravatar('test@example.com'),
          name: 'Test User',
          roles: ['ROLE_USER'],
          version: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        userId: ulid(),
        version: 0,
      },
      state: BookState.LOANED,
      title: 'A book',
      version: 0,
      withdrawnAt: null,
      withdrawnNote: null,
      withdrawnReason: null,
    }),
}
