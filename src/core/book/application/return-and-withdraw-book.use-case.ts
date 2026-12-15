import { Withdrawal } from '@/core/book/domain/model/withdrawal'
import type { WithdrawBookRequest } from '@/core/book/dto/requests/withdraw-book.request'
import { DomainError } from '@/core/common/domain/errors/domain-error'
import type { UnitOfWork } from '@/core/common/domain/services/unit-of-work'
import { BookId } from '@/core/common/domain/value-objects/book-id'
import { ReturnBookService } from '@/core/loan/domain/services/return-book.service'

export const NOT_ON_LOAN =
  'Este libro ya no está prestado: puede que lo hayan devuelto. Recarga la página.'

export class ReturnAndWithdrawBookUseCase {
  constructor(private readonly unitOfWork: UnitOfWork) {}

  async with(command: WithdrawBookRequest): Promise<void> {
    const bookId = BookId.create(command.bookId)
    const withdrawal = Withdrawal.create(
      command.reason,
      new Date(),
      command.note,
    )

    return this.unitOfWork.run(async ({ books, loans }) => {
      const book = await books
        .findLoaned(bookId)
        .catch(() => Promise.reject(DomainError.cause(NOT_ON_LOAN)))
      await book.withdraw(new ReturnBookService(loans), withdrawal)

      return books.save(book)
    })
  }
}
