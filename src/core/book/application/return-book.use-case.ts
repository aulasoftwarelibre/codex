import type { LoanedBook } from '@/core/book/domain/model/loaned-book.entity'
import type { Books } from '@/core/book/domain/services/books.repository'
import type { ReturnBookRequest } from '@/core/book/dto/requests/return-book.request'
import { BookId } from '@/core/common/domain/value-objects/book-id'
import { UserId } from '@/core/common/domain/value-objects/user-id'
import type { ReturnBookService } from '@/core/loan/domain/services/return-book.service'

export class ReturnBookUseCase {
  constructor(
    private readonly books: Books,
    private readonly returnBookService: ReturnBookService,
  ) {}

  async with(command: ReturnBookRequest) {
    const book = await this.findLoanedBook(command.bookId)

    return this.returnBook(book, command)
  }

  private async findLoanedBook(bookId: string) {
    const _bookId = BookId.create(bookId)

    return this.books.findLoaned(_bookId)
  }

  private async returnBook(book: LoanedBook, command: ReturnBookRequest) {
    await book.doAvailable(
      this.returnBookService,
      UserId.create(command.userId),
      command.isAdmin,
    )
    return this.books.save(book)
  }
}
