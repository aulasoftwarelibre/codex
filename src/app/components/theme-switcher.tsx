'use client'

import { MoonIcon, SunIcon } from '@heroicons/react/24/solid'
import { Switch } from '@heroui/react'

import { useTheme } from '@/lib/hooks/use-theme'

export function ThemeSwitcher() {
  const { mounted, setTheme, theme } = useTheme()

  if (!mounted) return

  return (
    <Switch
      aria-label="Cambiar tema"
      data-testid="theme-switcher"
      isSelected={theme === 'light'}
      onChange={(isSelected) => setTheme(isSelected ? 'light' : 'dark')}
      size="md"
    >
      <Switch.Content>
        <Switch.Control className="flex items-center gap-1">
          <SunIcon height={16} width={16} />
          <Switch.Thumb />
          <MoonIcon height={16} width={16} />
        </Switch.Control>
      </Switch.Content>
    </Switch>
  )
}
