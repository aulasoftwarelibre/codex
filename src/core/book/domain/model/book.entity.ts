import type { Withdrawal } from '@/core/book/domain/model/withdrawal'
import { AggregateRoot } from '@/core/common/domain/model/aggregate-root'
import type { BookId } from '@/core/common/domain/value-objects/book-id'
import type { FullNames } from '@/core/common/domain/value-objects/fullnames'
import type { Isbn } from '@/core/common/domain/value-objects/isbn'
import type { Title } from '@/core/common/domain/value-objects/title'

export enum BookState {
  AVAILABLE = 'AVAILABLE',
  LOANED = 'LOANED',
  WITHDRAWN = 'WITHDRAWN',
}

export abstract class Book extends AggregateRoot {
  protected _withdrawal?: Withdrawal

  constructor(
    protected _id: BookId,
    protected _title: Title,
    protected _authors: FullNames,
    protected _state: BookState = BookState.AVAILABLE,
    protected _isbn?: Isbn,
  ) {
    super()
  }

  get id(): BookId {
    return this._id
  }

  get title(): Title {
    return this._title
  }

  set title(title: Title) {
    this._title = title
  }

  get authors(): FullNames {
    return this._authors
  }

  set authors(authors: FullNames) {
    this._authors = authors
  }

  get isbn(): Isbn | undefined {
    return this._isbn
  }

  set isbn(isbn: Isbn | undefined) {
    this._isbn = isbn
  }

  get state(): BookState {
    return this._state
  }

  get withdrawal(): Withdrawal | undefined {
    return this._withdrawal
  }
}
