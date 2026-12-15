export const MANAGEMENT_LOANS_PAGE_SIZE = 20

/** From this many days, a loan stands out so that the book can be asked for. */
export const LONG_LOAN_DAYS = 90

export const managementLoanTabs = ['open', 'past'] as const

export type ManagementLoanTab = (typeof managementLoanTabs)[number]

export interface ManagementLoansRequest {
  /** The book chosen for the loan being registered, with the panel open. */
  book?: string
  /** From 1. */
  page: number
  /** Open to register a loan. */
  panel?: 'new'
  query: string
  tab: ManagementLoanTab
}

type Raw = Record<string, string | string[] | undefined>

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value

/** From the address: anything unknown falls back to the default. */
export function parseManagementLoansRequest(raw: Raw): ManagementLoansRequest {
  const page = Number(first(raw.page))
  const tab = first(raw.tab)

  return {
    book: first(raw.book)?.trim() || undefined,
    page: Number.isInteger(page) && page > 0 ? page : 1,
    panel: first(raw.panel) === 'new' ? 'new' : undefined,
    query: first(raw.query)?.trim() ?? '',
    tab: managementLoanTabs.find((t) => t === tab) ?? 'open',
  }
}
