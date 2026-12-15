const spain = new Intl.DateTimeFormat('en-CA', {
  day: '2-digit',
  month: '2-digit',
  timeZone: 'Europe/Madrid',
  year: 'numeric',
})

const dayNumber = (date: Date) => Date.parse(`${spain.format(date)}T00:00:00Z`)

/** Calendar days from one moment to another, counted in Spanish time. */
export function calendarDays(from: Date, to: Date): number {
  return Math.round((dayNumber(to) - dayNumber(from)) / 86_400_000)
}
