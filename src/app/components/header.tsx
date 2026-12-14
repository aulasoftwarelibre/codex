'use client'

import Link from 'next/link'
import { HeaderAuthenticatedMenu } from '@/app/components/header-authenticated-menu'
import { HeaderSearchInput } from '@/app/components/header-search-input'
import { HeaderUnauthenticatedMenu } from '@/app/components/header-unauthenticated-menu'
import { Navbar } from '@/app/components/navbar'
import { ThemeSwitcher } from '@/app/components/theme-switcher'
import { Logo } from '@/components/image/logo'
import type { UserResponse } from '@/core/user/dto/responses/user.response'

interface HeaderProperties {
  user?: UserResponse
}

export function Header(properties: HeaderProperties) {
  const { user } = properties

  const AuthNavbarItem = user ? (
    <HeaderAuthenticatedMenu user={user} />
  ) : (
    <HeaderUnauthenticatedMenu />
  )

  return (
    <Navbar position="static">
      <Navbar.Brand>
        <Logo className="mr-1 h-8 w-8 fill-slate-500 stroke-2" />
        <Link className="text-2xl font-extrabold text-inherit" href="/books">
          Codex
        </Link>
      </Navbar.Brand>
      <Navbar.Content justify="end">
        <Navbar.Item>
          <HeaderSearchInput />
        </Navbar.Item>
        <Navbar.Item>
          <ThemeSwitcher />
        </Navbar.Item>
        <Navbar.Item>{AuthNavbarItem}</Navbar.Item>
      </Navbar.Content>
    </Navbar>
  )
}
