'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { currentPage, sections } from '@/app/components/sections'
import { Icon } from '@/components/ui/icon'
import type { UserResponse } from '@/core/user/dto/responses/user.response'

interface BottomBarProperties {
  user?: UserResponse
}

/** Only on phones, instead of the sections of the header. */
export function BottomBar({ user }: BottomBarProperties) {
  const pathname = usePathname()

  if (!user) return null

  const shown = [
    sections.catalog,
    sections.myLoans,
    ...(user.roles.includes('ROLE_ADMIN') ? [sections.management] : []),
  ]

  return (
    <nav aria-label="Navegación" className="tabbar">
      {shown.map((section) => (
        <Link
          aria-current={currentPage(section, pathname)}
          className="tab"
          href={section.href}
          key={section.label}
        >
          <Icon name={section.icon} size={22} />
          {section.label}
        </Link>
      ))}
    </nav>
  )
}
