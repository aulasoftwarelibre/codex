import type { DeepReadonly } from 'ts-essentials'

type MyLoanResponse = DeepReadonly<{
  authors: string[]
  bookId: string
  /** Without it, the cover is drawn. */
  image?: string
  startsAt: Date
  title: string
}>

type MyLoanHistoryResponse = DeepReadonly<
  MyLoanResponse & { finishedAt: Date; id: string }
>

interface BookOfLoan {
  authors: string[]
  cover: { updatedAt: Date } | null
  id: string
  title: string
}

const bookOf = (book: BookOfLoan) => ({
  authors: book.authors,
  bookId: book.id,
  ...(book.cover
    ? {
        image: `/api/books/${book.id}/cover?v=${book.cover.updatedAt.getTime()}`,
      }
    : {}),
  title: book.title,
})

const MyLoanResponse = {
  fromType: (loan: { book: BookOfLoan; startsAt: Date }): MyLoanResponse => ({
    ...bookOf(loan.book),
    startsAt: loan.startsAt,
  }),
}

const MyLoanHistoryResponse = {
  fromType: (loan: {
    book: BookOfLoan
    finishedAt: Date
    id: string
    startsAt: Date
  }): MyLoanHistoryResponse => ({
    ...bookOf(loan.book),
    finishedAt: loan.finishedAt,
    id: loan.id,
    startsAt: loan.startsAt,
  }),
}

export { MyLoanHistoryResponse, MyLoanResponse }
