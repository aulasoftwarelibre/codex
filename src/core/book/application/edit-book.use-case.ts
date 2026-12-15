import type { Book } from '@/core/book/domain/model/book.entity'
import type { Books } from '@/core/book/domain/services/books.repository'
import type { EditBookRequest } from '@/core/book/dto/requests/edit-book.request'
import { BookId } from '@/core/common/domain/value-objects/book-id'
import { FullNames } from '@/core/common/domain/value-objects/fullnames'
import { Isbn } from '@/core/common/domain/value-objects/isbn'
import { Title } from '@/core/common/domain/value-objects/title'

export class EditBookUseCase {
  constructor(private readonly books: Books) {}

  async with(command: EditBookRequest): Promise<void> {
    const bookId = BookId.create(command.id)
    const book = await this.findBook(bookId)

    return this.updateBook(book, command)
  }

  private async findBook(bookId: BookId): Promise<Book> {
    try {
      return await this.books.findAvailable(bookId)
    } catch {
      try {
        return await this.books.findLoaned(bookId)
      } catch {
        return this.books.findWithdrawn(bookId)
      }
    }
  }

  private async updateBook(
    book: Book,
    command: EditBookRequest,
  ): Promise<void> {
    const authors = FullNames.create(command.authors)
    const title = Title.create(command.title)

    book.authors = authors
    book.title = title
    book.isbn = command.isbn ? Isbn.create(command.isbn) : undefined

    return this.books.save(book)
  }
}
