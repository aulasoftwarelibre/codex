import type { DeepReadonly } from 'ts-essentials'

import type { ManagementBookState } from '@/core/book/dto/requests/management-books.request'
import type { CatalogBook } from '@/core/book/dto/responses/catalog.response'

export type ManagementBooksResponse = DeepReadonly<{
  books: CatalogBook[]
  /** How many books each filter leaves, with the search applied. */
  counts: Record<ManagementBookState, number>
  /** Of the whole library, whatever the search. */
  library: { books: number; lent: number; withdrawn: number }
  /** From 1; the last one when the request went past it. */
  page: number
  /** Books left by the filters, in every page. */
  total: number
}>
