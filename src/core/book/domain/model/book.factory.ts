import { AvailableBook } from '@/core/book/domain/model/available-book.entity'
import type { CreateBookRequest } from '@/core/book/dto/requests/create-book.request'
import { BookId } from '@/core/common/domain/value-objects/book-id'
import { FullNames } from '@/core/common/domain/value-objects/fullnames'
import { Isbn } from '@/core/common/domain/value-objects/isbn'
import { Title } from '@/core/common/domain/value-objects/title'

export const BookFactory = {
  create: (bookResponse: CreateBookRequest): AvailableBook => {
    const bookId = BookId.create(bookResponse.id)
    const title = Title.create(bookResponse.title)
    const authors = FullNames.create(bookResponse.authors)

    const isbn = bookResponse.isbn ? Isbn.create(bookResponse.isbn) : undefined

    return new AvailableBook(bookId, title, authors, undefined, isbn)
  },
}
