import type { AvailableBook } from '@/core/book/domain/model/available-book.entity'
import type { Book } from '@/core/book/domain/model/book.entity'
import type { LoanedBook } from '@/core/book/domain/model/loaned-book.entity'
import type { WithdrawnBook } from '@/core/book/domain/model/withdrawn-book.entity'
import type { BookId } from '@/core/common/domain/value-objects/book-id'

export interface Books {
  findAvailable(id: BookId): Promise<AvailableBook>
  findLoaned(id: BookId): Promise<LoanedBook>
  findWithdrawn(id: BookId): Promise<WithdrawnBook>
  save(book: Book): Promise<void>
}
