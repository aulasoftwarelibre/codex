const TIME_ZONE = 'Europe/Madrid'
const DAY = 24 * 60 * 60 * 1000

const dayInSpain = new Intl.DateTimeFormat('en-CA', {
  day: '2-digit',
  month: '2-digit',
  timeZone: TIME_ZONE,
  year: 'numeric',
})

const long = new Intl.DateTimeFormat('es-ES', {
  dateStyle: 'long',
  timeZone: TIME_ZONE,
})

const short = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'short',
  timeZone: TIME_ZONE,
  year: 'numeric',
})

// The Spanish day, as midnight UTC, so that whole days can be subtracted
function calendarDay(date: Date | string) {
  return Date.parse(dayInSpain.format(new Date(date)))
}

/** Calendar days in Spanish time: a loan opened yesterday is 1 day old. */
export function daysSince(start: Date | string, now: Date = new Date()) {
  return Math.round((calendarDay(now) - calendarDay(start)) / DAY)
}

/** "3 de noviembre de 2026" */
export function longDate(date: Date | string) {
  return long.format(new Date(date))
}

/** "3 nov 2026" */
export function shortDate(date: Date | string) {
  return short.format(new Date(date))
}
