const PALETTES = 10
const LAYOUTS = 4

// FNV-1a: changing it would change the cover of every book
function hash(text: string) {
  let value = 0x811c9dc5
  for (let index = 0; index < text.length; index++) {
    value = Math.imul(value ^ text.charCodeAt(index), 0x01000193) >>> 0
  }
  return value
}

export function coverDesign(bookId: string) {
  const value = hash(bookId)

  return {
    layout: Math.floor(value / PALETTES) % LAYOUTS,
    palette: value % PALETTES,
  }
}

export type TitleSize = 'm' | 's' | 'xs'

/** Long words would be cut in two and long titles would not fit. */
export function titleSize(title: string): TitleSize {
  const longestWord = Math.max(
    ...title.split(/[\s-]+/).map((word) => word.length),
  )

  if (longestWord >= 16 || title.length >= 90) return 'xs'
  if (longestWord >= 13 || title.length >= 45) return 's'
  return 'm'
}
