import type { LoanBookRequest } from '@/core/book/dto/requests/loan-book.request'
import type { UnitOfWork } from '@/core/common/domain/services/unit-of-work'
import { BookId } from '@/core/common/domain/value-objects/book-id'
import { UserId } from '@/core/common/domain/value-objects/user-id'
import { LoanBookService } from '@/core/loan/domain/services/loan-book.service'

export class LoanBookUseCase {
  constructor(private readonly unitOfWork: UnitOfWork) {}

  async with(command: LoanBookRequest): Promise<void> {
    const bookId = BookId.create(command.bookId)
    const userId = UserId.create(command.userId)

    return this.unitOfWork.run(async ({ books, loans }) => {
      const book = await books.findAvailable(bookId)
      await book.loanTo(userId, new LoanBookService(loans))

      return books.save(book)
    })
  }
}
