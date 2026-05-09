import { Book, BookState } from '@/core/book/domain/model/book.entity'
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
}
