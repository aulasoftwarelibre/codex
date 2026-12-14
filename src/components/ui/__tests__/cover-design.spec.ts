import { describe, expect, it } from 'vitest'

import { coverDesign, titleSize } from '@/components/ui/cover-design'

const ids = Array.from({ length: 2000 }, (_, index) => `book-${index}`)

describe('the drawn cover of a book', () => {
  it('uses the ten palettes and the four layouts in every combination', () => {
    const designs = new Set(
      ids.map((id) => {
        const { layout, palette } = coverDesign(id)
        return `${palette}-${layout}`
      }),
    )

    const all = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap((palette) =>
      [0, 1, 2, 3].map((layout) => `${palette}-${layout}`),
    )
    expect([...designs].sort()).toEqual(all)
  })

  it('never changes for a book', () => {
    expect(coverDesign('01HF8Z3V5T6Q9W2E4R7Y1K0M3N')).toEqual({
      layout: 3,
      palette: 8,
    })
  })
})

describe('the size of a drawn title', () => {
  it.each([
    ['The Pragmatic Programmer', 'm'],
    ['Structure and Interpretation of Computer Programs', 's'],
    ['Electroencefalografía digital', 'xs'],
    ['Entender los sistemas operativos en tres partes fáciles', 's'],
    [
      'Sistemas operativos en tres partes: una introducción a la memoria, los procesos y el disco para el aula',
      'xs',
    ],
  ])('makes room for long words and long titles: %s', (title, expected) => {
    expect(titleSize(title)).toBe(expected)
  })
})
