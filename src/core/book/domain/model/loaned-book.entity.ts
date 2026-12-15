import { Book, BookState } from '@/core/book/domain/model/book.entity'
import type { Withdrawal } from '@/core/book/domain/model/withdrawal'
import { DomainError } from '@/core/common/domain/errors/domain-error'
import type { BookId } from '@/core/common/domain/value-objects/book-id'
import type { FullNames } from '@/core/common/domain/value-objects/fullnames'
import type { Isbn } from '@/core/common/domain/value-objects/isbn'
import type { Title } from '@/core/common/domain/value-objects/title'
import type { UserId } from '@/core/common/domain/value-objects/user-id'
import type { Loan } from '@/core/loan/domain/model/loan.entity'
import type { ReturnBookService } from '@/core/loan/domain/services/return-book.service'

export class LoanedBook extends Book {
  constructor(
    protected _id: BookId,
    protected _title: Title,
    protected _authors: FullNames,
    protected _loan: Loan,
    _isbn?: Isbn,
  ) {
    super(_id, _title, _authors, BookState.LOANED, _isbn)
  }

  async doAvailable(
    returnBookService: ReturnBookService,
    userId: UserId,
    isAdmin: boolean,
  ): Promise<void> {
    if (!isAdmin && !this._loan.userId.equals(userId)) {
      throw DomainError.cause(
        'Solo quien tiene el libro prestado puede devolverlo.',
      )
    }

    this._state = BookState.AVAILABLE

    return returnBookService.with(this)
  }

  async withdraw(
    returnBookService: ReturnBookService,
    withdrawal: Withdrawal,
  ): Promise<void> {
    this._state = BookState.WITHDRAWN
    this._withdrawal = withdrawal

    return returnBookService.with(this)
  }
}
