export const MANAGEMENT_BOOKS_PAGE_SIZE = 20

export const managementBookStates = [
  'all',
  'free',
  'lent',
  'withdrawn',
] as const

export type ManagementBookState = (typeof managementBookStates)[number]

export interface ManagementBooksRequest {
  /** From 1. */
  page: number
  /** The book being edited, or `new` for one being registered. */
  panel?: string
  query: string
  state: ManagementBookState
}

type Raw = Record<string, string | string[] | undefined>

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value

/** From the address: anything unknown falls back to the default. */
export function parseManagementBooksRequest(raw: Raw): ManagementBooksRequest {
  const page = Number(first(raw.page))
  const state = first(raw.state)

  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    panel: first(raw.panel)?.trim() || undefined,
    query: first(raw.query)?.trim() ?? '',
    state: managementBookStates.find((s) => s === state) ?? 'all',
  }
}
