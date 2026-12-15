export const CATALOG_PAGE_SIZE = 12
const MAX_SHOWN = 1000

export const catalogStates = ['all', 'free', 'lent', 'mine'] as const
export const catalogScores = ['any', '4', '4.5'] as const
export const catalogSorts = ['title', 'author', 'score', 'reviews'] as const

export type CatalogState = (typeof catalogStates)[number]
export type CatalogScore = (typeof catalogScores)[number]
export type CatalogSort = (typeof catalogSorts)[number]

export interface CatalogRequest {
  query: string
  score: CatalogScore
  shown: number
  sort: CatalogSort
  state: CatalogState
}

type Raw = Record<string, string | string[] | undefined>

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value

function oneOf<T extends string>(
  options: readonly T[],
  value: string | undefined,
): T {
  return options.find((option) => option === value) ?? (options[0] as T)
}

/** From the address: anything unknown falls back to the default. */
export function parseCatalogRequest(raw: Raw): CatalogRequest {
  const shown = Number(first(raw.shown))

  return {
    query: first(raw.query)?.trim() ?? '',
    score: oneOf(catalogScores, first(raw.score)),
    shown:
      Number.isInteger(shown) && shown > 0
        ? Math.min(shown, MAX_SHOWN)
        : CATALOG_PAGE_SIZE,
    sort: oneOf(catalogSorts, first(raw.sort)),
    state: oneOf(catalogStates, first(raw.state)),
  }
}
