import { Withdrawal } from '@/core/book/domain/model/withdrawal'
import type { Books } from '@/core/book/domain/services/books.repository'
import type { WithdrawBookRequest } from '@/core/book/dto/requests/withdraw-book.request'
import { DomainError } from '@/core/common/domain/errors/domain-error'
import { BookId } from '@/core/common/domain/value-objects/book-id'

export const ON_LOAN =
  'Este libro está prestado: antes hay que registrar su devolución.'

export class WithdrawBookUseCase {
  constructor(private readonly books: Books) {}

  async with(command: WithdrawBookRequest): Promise<void> {
    const bookId = BookId.create(command.bookId)
    const withdrawal = Withdrawal.create(
      command.reason,
      new Date(),
      command.note,
    )
    const book = await this.books.findAvailable(bookId).catch(async () => {
      const onLoan = await this.books.findLoaned(bookId).then(
        () => true,
        () => false,
      )

      throw DomainError.cause(
        onLoan ? ON_LOAN : 'Este libro no está disponible.',
      )
    })

    book.withdraw(withdrawal)

    return this.books.save(book)
  }
}
