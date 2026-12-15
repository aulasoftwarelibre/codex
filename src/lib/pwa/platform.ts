/** iPhone and iPad, which also says it is a Mac but has a touch screen. */
export function isIos(): boolean {
  if (typeof navigator === 'undefined') return false

  const agent = navigator.userAgent

  return (
    /iPhone|iPad|iPod/.test(agent) ||
    (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1)
  )
}

/** Opened from its icon, not from the browser. */
export function isInstalled(): boolean {
  if (typeof window === 'undefined') return false

  return (
    (navigator as { standalone?: boolean }).standalone === true ||
    window.matchMedia?.('(display-mode: standalone)').matches === true
  )
}
