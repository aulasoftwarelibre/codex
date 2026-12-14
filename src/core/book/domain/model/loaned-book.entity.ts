import { Book, BookState } from '@/core/book/domain/model/book.entity'
import { DomainError } from '@/core/common/domain/errors/domain-error'
import type { BookId } from '@/core/common/domain/value-objects/book-id'
import type { FullNames } from '@/core/common/domain/value-objects/fullnames'
import type { Image } from '@/core/common/domain/value-objects/image'
import type { Title } from '@/core/common/domain/value-objects/title'
import type { UserId } from '@/core/common/domain/value-objects/user-id'
import type { Loan } from '@/core/loan/domain/model/loan.entity'
import type { ReturnBookService } from '@/core/loan/domain/services/return-book.service'

export class LoanedBook extends Book {
  constructor(
    protected _id: BookId,
    protected _title: Title,
    protected _authors: FullNames,
    protected _image: Image,
    protected _loan: Loan,
  ) {
    super(_id, _title, _authors, _image, BookState.LOANED)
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
}
