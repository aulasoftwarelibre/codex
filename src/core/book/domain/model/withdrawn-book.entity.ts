import { Book, BookState } from '@/core/book/domain/model/book.entity'
import type { Withdrawal } from '@/core/book/domain/model/withdrawal'
import type { BookId } from '@/core/common/domain/value-objects/book-id'
import type { FullNames } from '@/core/common/domain/value-objects/fullnames'
import type { Isbn } from '@/core/common/domain/value-objects/isbn'
import type { Title } from '@/core/common/domain/value-objects/title'

export class WithdrawnBook extends Book {
  constructor(
    _id: BookId,
    _title: Title,
    _authors: FullNames,
    withdrawal: Withdrawal,
    _isbn?: Isbn,
  ) {
    super(_id, _title, _authors, BookState.WITHDRAWN, _isbn)
    this._withdrawal = withdrawal
  }

  restore(): void {
    this._state = BookState.AVAILABLE
    this._withdrawal = undefined
  }
}
