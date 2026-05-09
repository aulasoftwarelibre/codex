'use client'

import { MoonIcon, SunIcon } from '@heroicons/react/24/solid'
import { Switch } from '@heroui/switch'

import { useTheme } from '@/lib/hooks/use-theme'

export function ThemeSwitcher() {
  const { mounted, setTheme, theme } = useTheme()

  if (!mounted) return

  return (
    <Switch
      color="secondary"
      data-testid="theme-switcher"
      isSelected={theme === 'light'}
      endContent={<MoonIcon />}
      onValueChange={(isSelected) => setTheme(isSelected ? 'light' : 'dark')}
      size="md"
      startContent={<SunIcon />}
    />
  )
}
