import { useTheme as useNextTheme } from 'next-themes'
import { useEffect, useState } from 'react'

/** `theme` is what the person chose, maybe `system`; `isDark`, what is shown. */
export function useTheme() {
  const [mounted, setMounted] = useState(false)
  const { resolvedTheme, setTheme, theme } = useNextTheme()

  useEffect(() => {
    setMounted(true)
  }, [])

  return {
    isDark: mounted && resolvedTheme === 'dark',
    mounted,
    setTheme,
    theme,
  }
}
