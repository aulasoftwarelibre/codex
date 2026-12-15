import type { DeepReadonly } from 'ts-essentials'

type ManagementLoan = DeepReadonly<{
  book: {
    authors: string[]
    id: string
    /** Without it, the cover is drawn. */
    image?: string
    title: string
  }
  /** Calendar days in Spanish time; of an open loan, until today. */
  days: number
  /** Only past loans. */
  finishedAt?: Date
  id: string
  /** Of an open loan, from the limit for asking for the book. */
  long: boolean
  startsAt: Date
  /** None when the borrower's account was deleted. */
  user?: { email: string; id: string; image: string; name: string }
}>

type ManagementLoansResponse = DeepReadonly<{
  /** Of the whole library, whatever the search. */
  counts: { open: number; past: number }
  loans: ManagementLoan[]
  /** From 1; the last one when the request went past it. */
  page: number
  /** Loans left by the search in this tab, in every page. */
  total: number
}>

export type { ManagementLoan, ManagementLoansResponse }
