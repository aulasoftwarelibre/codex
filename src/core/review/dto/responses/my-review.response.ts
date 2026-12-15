import type { DeepReadonly } from 'ts-essentials'

type MyReviewResponse = DeepReadonly<{
  authors: string[]
  bookId: string
  bookTitle: string
  description: string
  id: string
  /** Without it, the cover is drawn. */
  image?: string
  score: number
  title: string
}>

interface MyReviewType {
  book: {
    authors: string[]
    cover: { updatedAt: Date } | null
    id: string
    title: string
  }
  description: string
  id: string
  score: number
  title: string
}

const MyReviewResponse = {
  fromType: ({ book, ...review }: MyReviewType): MyReviewResponse => ({
    authors: book.authors,
    bookId: book.id,
    bookTitle: book.title,
    description: review.description,
    id: review.id,
    ...(book.cover
      ? {
          image: `/api/books/${book.id}/cover?v=${book.cover.updatedAt.getTime()}`,
        }
      : {}),
    score: review.score,
    title: review.title,
  }),
}

export { MyReviewResponse }
