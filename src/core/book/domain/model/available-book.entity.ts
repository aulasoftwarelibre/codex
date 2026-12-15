import { Book, BookState } from '@/core/book/domain/model/book.entity'
import type { Withdrawal } from '@/core/book/domain/model/withdrawal'
import type { UserId } from '@/core/common/domain/value-objects/user-id'
import type { LoanBookService } from '@/core/loan/domain/services/loan-book.service'

export class AvailableBook extends Book {
  async loanTo(
    userId: UserId,
    loanBookService: LoanBookService,
  ): Promise<void> {
    this._state = BookState.LOANED

    return loanBookService.with(this, userId)
  }

  withdraw(withdrawal: Withdrawal): void {
    this._state = BookState.WITHDRAWN
    this._withdrawal = withdrawal
  }
}
