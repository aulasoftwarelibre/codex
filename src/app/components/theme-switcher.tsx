'use client'

import { MoonIcon, SunIcon } from '@heroicons/react/24/solid'
import { Switch } from '@heroui/react'

import { useTheme } from '@/lib/hooks/use-theme'

export function ThemeSwitcher() {
  const { mounted, setTheme, theme } = useTheme()

  if (!mounted) return

  const ThemeIcon = theme === 'light' ? SunIcon : MoonIcon

  return (
    <Switch
      aria-label="Cambiar tema"
      data-testid="theme-switcher"
      isSelected={theme === 'light'}
      onChange={(isSelected) => setTheme(isSelected ? 'light' : 'dark')}
      size="lg"
    >
      <Switch.Content>
        <Switch.Control>
          <Switch.Thumb className="w-5 [--switch-thumb-offset:calc(100%-1.5rem)]">
            <Switch.Icon>
              <ThemeIcon height={14} width={14} />
            </Switch.Icon>
          </Switch.Thumb>
        </Switch.Control>
      </Switch.Content>
    </Switch>
  )
}
