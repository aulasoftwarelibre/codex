import type { ReturnBookRequest } from '@/core/book/dto/requests/return-book.request'
import type { UnitOfWork } from '@/core/common/domain/services/unit-of-work'
import { BookId } from '@/core/common/domain/value-objects/book-id'
import { UserId } from '@/core/common/domain/value-objects/user-id'
import { ReturnBookService } from '@/core/loan/domain/services/return-book.service'

export class ReturnBookUseCase {
  constructor(private readonly unitOfWork: UnitOfWork) {}

  async with(command: ReturnBookRequest): Promise<void> {
    const bookId = BookId.create(command.bookId)
    const userId = UserId.create(command.userId)

    return this.unitOfWork.run(async ({ books, loans }) => {
      const book = await books.findLoaned(bookId)
      await book.doAvailable(
        new ReturnBookService(loans),
        userId,
        command.isAdmin,
      )

      return books.save(book)
    })
  }
}
