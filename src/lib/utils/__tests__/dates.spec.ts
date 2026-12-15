import { describe, expect, it } from 'vitest'

import { daysSince, longDate, shortDate } from '@/lib/utils/dates'

describe('dates', () => {
  it('should count calendar days in Spanish time', () => {
    // 00:30 and 23:00 of the same day in Madrid, on two days in UTC
    expect(
      daysSince(
        new Date('2026-11-03T23:30:00Z'),
        new Date('2026-11-04T22:00:00Z'),
      ),
    ).toBe(0)
    // 23:30 in Madrid, and 00:10 of the next day
    expect(
      daysSince(
        new Date('2026-11-03T22:30:00Z'),
        new Date('2026-11-03T23:10:00Z'),
      ),
    ).toBe(1)
    expect(
      daysSince(
        new Date('2026-11-03T10:00:00Z'),
        new Date('2026-12-14T09:00:00Z'),
      ),
    ).toBe(41)
  })

  it('should not lose a day when the clocks change', () => {
    expect(
      daysSince(
        new Date('2026-03-28T23:30:00Z'),
        new Date('2026-03-29T22:10:00Z'),
      ),
    ).toBe(1)
  })

  it('should write dates in Spanish, on the Spanish day', () => {
    const date = new Date('2026-11-02T23:30:00Z')

    expect(longDate(date)).toBe('3 de noviembre de 2026')
    expect(shortDate(date)).toBe('3 nov 2026')
  })
})
