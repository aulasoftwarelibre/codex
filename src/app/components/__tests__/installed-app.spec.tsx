import { act, cleanup, render } from '@testing-library/react'
import { ThemeProvider } from 'next-themes'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { InstalledApp } from '@/app/components/installed-app'

function themeColors() {
  return [...document.querySelectorAll('meta[name="theme-color"]')].map(
    (meta) => meta.getAttribute('content'),
  )
}

describe('InstalledApp', () => {
  beforeEach(() => {
    for (const media of [
      '(prefers-color-scheme: light)',
      '(prefers-color-scheme: dark)',
    ]) {
      const meta = document.createElement('meta')
      meta.name = 'theme-color'
      meta.media = media
      meta.content = media.includes('dark') ? '#272b29' : '#ffffff'
      document.head.append(meta)
    }
  })
  afterEach(() => {
    cleanup()
    for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
      meta.remove()
    }
    localStorage.clear()
    vi.unstubAllGlobals()
  })

  it.each([
    ['dark', '#272b29'],
    ['light', '#ffffff'],
  ])('paints the phone bars with the %s theme chosen', async (theme, color) => {
    localStorage.setItem('theme', theme)

    await act(async () =>
      render(
        <ThemeProvider attribute="class" defaultTheme="system">
          <InstalledApp />
        </ThemeProvider>,
      ),
    )

    expect(themeColors()).toEqual([color, color])
  })

  it('registers the worker that shows the page without a connection', async () => {
    const postMessage = vi.fn()
    const register = vi.fn().mockResolvedValue({ active: { postMessage } })
    vi.stubGlobal('navigator', {
      ...navigator,
      serviceWorker: { register },
      userAgent: navigator.userAgent,
    })

    await act(async () => render(<InstalledApp />))

    expect(register).toHaveBeenCalledWith('/sw.js', {
      scope: '/',
      updateViaCache: 'none',
    })
    expect(postMessage).toHaveBeenCalledWith('refresh-offline')
  })
})
