import type { BookId } from '@/core/common/domain/value-objects/book-id'
import type { LoanId } from '@/core/common/domain/value-objects/loan-id'
import type { Loan } from '@/core/loan/domain/model/loan.entity'

export interface Loans {
  ofBook(bookId: BookId): Promise<Loan>
  remove(id: LoanId): Promise<void>
  save(loan: Loan): Promise<void>
}
