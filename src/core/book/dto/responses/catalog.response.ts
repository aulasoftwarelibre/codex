import type { DeepReadonly } from 'ts-essentials'

import type {
  CatalogScore,
  CatalogState,
} from '@/core/book/dto/requests/catalog.request'
import type { BookResponse } from '@/core/book/dto/responses/book.response'

type CatalogBook = DeepReadonly<
  Omit<BookResponse, 'image'> & {
    /** Without it, the cover is drawn. */
    image?: string
    reviews: number
    /** Average rounded to one decimal; none without reviews. */
    score?: number
  }
>

type CatalogResponse = DeepReadonly<{
  /** Of the whole library, whatever the filters. */
  available: number
  books: CatalogBook[]
  counts: {
    score: Record<CatalogScore, number>
    state: Record<CatalogState, number>
  }
  /** The books the user has on loan, whatever the filters. */
  mine: CatalogBook[]
  /** Books left by the filters, shown or not. */
  total: number
}>

const CatalogResponse = {
  withoutBorrower: (book: CatalogBook): CatalogBook => {
    if (!book.loan) return book

    const { user: _user, ...loan } = book.loan

    return { ...book, loan }
  },
}

export type { CatalogBook }
export { CatalogResponse }
