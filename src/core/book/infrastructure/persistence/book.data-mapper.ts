import { AvailableBook } from '@/core/book/domain/model/available-book.entity'
import type { Book } from '@/core/book/domain/model/book.entity'
import { LoanedBook } from '@/core/book/domain/model/loaned-book.entity'
import { Withdrawal } from '@/core/book/domain/model/withdrawal'
import { WithdrawnBook } from '@/core/book/domain/model/withdrawn-book.entity'
import type { BookType } from '@/core/book/infrastructure/persistence/book.type'
import { BookId } from '@/core/common/domain/value-objects/book-id'
import { FullName } from '@/core/common/domain/value-objects/fullname'
import { FullNames } from '@/core/common/domain/value-objects/fullnames'
import { Isbn } from '@/core/common/domain/value-objects/isbn'
import { LoanId } from '@/core/common/domain/value-objects/loan-id'
import { Title } from '@/core/common/domain/value-objects/title'
import { UserId } from '@/core/common/domain/value-objects/user-id'
import { Loan } from '@/core/loan/domain/model/loan.entity'

const BookDataMapper = {
  toAvailableBook: (book: BookType): AvailableBook =>
    AvailableBook.withVersion(
      book.version,
      new BookId(book.id),
      new Title(book.title),
      new FullNames(book.authors.map((author) => new FullName(author))),
      undefined,
      book.isbn ? Isbn.create(book.isbn) : undefined,
    ),
  toLoanedBook: (book: BookType): LoanedBook =>
    LoanedBook.withVersion(
      book.version,
      new BookId(book.id),
      new Title(book.title),
      new FullNames(book.authors.map((author) => new FullName(author))),
      new Loan(
        new LoanId(book.loan!.id),
        new BookId(book.id),
        new UserId(book.loan!.user.id as string),
        book.loan!.startsAt as Date,
      ),
      book.isbn ? Isbn.create(book.isbn) : undefined,
    ),
  toWithdrawnBook: (book: BookType): WithdrawnBook =>
    WithdrawnBook.withVersion(
      book.version,
      new BookId(book.id),
      new Title(book.title),
      new FullNames(book.authors.map((author) => new FullName(author))),
      Withdrawal.create(
        book.withdrawnReason as string,
        book.withdrawnAt as Date,
        book.withdrawnNote,
      ),
      book.isbn ? Isbn.create(book.isbn) : undefined,
    ),
  toPrisma: (book: Book): Omit<BookType, 'cover' | 'loan'> => ({
    authors: book.authors.map((author) => author.value),
    id: book.id.value,
    isbn: book.isbn?.value ?? null,
    state: book.state,
    title: book.title.value,
    version: book.version,
    withdrawnAt: book.withdrawal?.at ?? null,
    withdrawnNote: book.withdrawal?.note ?? null,
    withdrawnReason: book.withdrawal?.reason ?? null,
  }),
} as const

export { BookDataMapper }
