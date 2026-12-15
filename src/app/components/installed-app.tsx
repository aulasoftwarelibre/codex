'use client'

import { useTheme } from 'next-themes'
import { useEffect } from 'react'

import { THEME_COLORS } from '@/lib/pwa/theme-colors'

/** What makes Codex behave as an app once installed. It draws nothing. */
export function InstalledApp() {
  const { resolvedTheme } = useTheme()

  useEffect(() => {
    if (!navigator.serviceWorker) return

    navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .then((registration) =>
        registration.active?.postMessage('refresh-offline'),
      )
      .catch(() => {})
  }, [])

  // The layout follows the system; this follows what the person chose
  useEffect(() => {
    if (resolvedTheme !== 'dark' && resolvedTheme !== 'light') return

    for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
      meta.setAttribute('content', THEME_COLORS[resolvedTheme])
    }
  }, [resolvedTheme])

  return null
}
