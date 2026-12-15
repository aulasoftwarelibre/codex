import { describe, expect, it } from 'vitest'

import { calendarDays } from '@/lib/utils/calendar-days'

describe('calendarDays', () => {
  it('counts calendar days in Spanish time, not elapsed hours', () => {
    // 23:30 in Madrid (winter) on the 1st, 00:30 on the 2nd: one day, 1 hour apart
    const from = new Date('2026-12-01T22:30:00Z')
    const to = new Date('2026-12-01T23:30:00Z')

    expect(calendarDays(from, to)).toBe(1)
  })

  it('is zero within the same Spanish day', () => {
    expect(
      calendarDays(
        new Date('2026-12-01T08:00:00Z'),
        new Date('2026-12-01T22:00:00Z'),
      ),
    ).toBe(0)
  })

  it('crosses the change to summer time without losing a day', () => {
    expect(
      calendarDays(
        new Date('2026-03-28T12:00:00Z'),
        new Date('2026-03-30T12:00:00Z'),
      ),
    ).toBe(2)
  })
})
