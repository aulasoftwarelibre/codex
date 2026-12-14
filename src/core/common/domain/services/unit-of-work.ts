import type { Books } from '@/core/book/domain/services/books.repository'
import type { Loans } from '@/core/loan/domain/services/loans.repository'

export interface Repositories {
  books: Books
  loans: Loans
}

export interface UnitOfWork {
  // Everything saved through the given repositories is kept, or nothing if work throws.
  run<T>(work: (repositories: Repositories) => Promise<T>): Promise<T>
}
