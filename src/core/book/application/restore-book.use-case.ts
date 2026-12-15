import type { Books } from '@/core/book/domain/services/books.repository'
import { DomainError } from '@/core/common/domain/errors/domain-error'
import { BookId } from '@/core/common/domain/value-objects/book-id'

export class RestoreBookUseCase {
  constructor(private readonly books: Books) {}

  async with(bookId: string): Promise<void> {
    const book = await this.books
      .findWithdrawn(BookId.create(bookId))
      .catch(() => {
        throw DomainError.cause('Este libro no está dado de baja.')
      })

    book.restore()

    return this.books.save(book)
  }
}
