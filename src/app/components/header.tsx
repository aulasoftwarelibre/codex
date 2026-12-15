'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { HeaderSearch } from '@/app/components/header-search'
import { currentPage, sections } from '@/app/components/sections'
import { UserMenu } from '@/app/components/user-menu'
import { IconButton, LinkButton } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import type { UserResponse } from '@/core/user/dto/responses/user.response'
import { useTheme } from '@/lib/hooks/use-theme'

interface HeaderProperties {
  /** Books the person has on loan. */
  loans?: number
  signOut: () => Promise<void>
  user?: UserResponse
}

export function Header({ loans, signOut, user }: HeaderProperties) {
  const pathname = usePathname()
  const { isDark, setTheme } = useTheme()

  const shown = [
    sections.catalog,
    ...(user?.roles.includes('ROLE_ADMIN') ? [sections.management] : []),
  ]

  return (
    <header className="hd">
      <div className="hd-in">
        <Link className="logo" href="/books">
          Codex<i>.</i>
        </Link>
        <nav aria-label="Principal" className="nv">
          {shown.map((section) => (
            <Link
              aria-current={currentPage(section, pathname)}
              className="nv-l"
              href={section.href}
              key={section.label}
            >
              {section.label}
            </Link>
          ))}
        </nav>
        <HeaderSearch />
        {user && (
          <LinkButton
            aria-label="Escanear un libro"
            className="phone:w-11 phone:px-0"
            href="/scan"
            variant="alt"
          >
            <Icon name="scan" />
            <span className="phone:hidden">Escanear</span>
          </LinkButton>
        )}
        <IconButton
          icon={isDark ? 'moon' : 'sun'}
          label="Cambiar entre tema claro y oscuro"
          onPress={() => setTheme(isDark ? 'light' : 'dark')}
        />
        {user ? (
          <UserMenu loans={loans} signOut={signOut} user={user} />
        ) : (
          <LinkButton href="/signin" variant="alt">
            Iniciar sesión
          </LinkButton>
        )}
      </div>
    </header>
  )
}
