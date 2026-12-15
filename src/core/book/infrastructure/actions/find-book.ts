'use server'

import { unstable_cache as cache } from 'next/cache'

import { BookResponse } from '@/core/book/dto/responses/book.response'
import { me } from '@/core/user/infrastructure/actions/me'
import { container } from '@/lib/container'

export async function findBook(
  bookId: string,
): Promise<BookResponse | undefined> {
  const getCachedBook = cache(
    async (id: string) => {
      try {
        return await container.findBook.with(id)
      } catch {
        return undefined
      }
    },
    [`book`],
    {
      tags: ['books', `book-${bookId}`],
    },
  )

  const [book, user] = await Promise.all([getCachedBook(bookId), me()])

  if (!book) return undefined
  if (book.withdrawal && !user?.roles.includes('ROLE_ADMIN')) return undefined

  return user ? book : BookResponse.withoutBorrower(book)
}
