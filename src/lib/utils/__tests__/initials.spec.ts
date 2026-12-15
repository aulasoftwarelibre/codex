import { describe, expect, it } from 'vitest'

import { initials } from '@/lib/utils/initials'

describe('initials', () => {
  it.each([
    ['Marta Cabello', 'MC'],
    ['Álvaro  Pineda Ruiz', 'ÁP'],
    ['íñigo', 'Í'],
  ])('takes the first two words of %s', (name, expected) => {
    expect(initials({ name })).toBe(expected)
  })

  it.each([null, '', '  '])('uses the email without a name (%j)', (name) => {
    expect(initials({ email: 'lector@example.org', name })).toBe('L')
  })
})
