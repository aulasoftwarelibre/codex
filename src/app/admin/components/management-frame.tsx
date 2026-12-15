import type { ReactNode } from 'react'

import { SegmentedLinks } from '@/components/ui/segmented'
import { Heading, Muted } from '@/components/ui/text'

/** Each section appears when its screen exists. */
const sections = [
  { href: '/admin/books', label: 'Libros' },
  { href: '/admin/loans', label: 'Préstamos' },
  { href: '/admin/users', label: 'Usuarios' },
]

interface ManagementFrameProperties {
  actions?: ReactNode
  children: ReactNode
  /** The `href` of the section being shown. */
  current: string
  summary: string
}

/** What the screens of Management share: the title, its sections and the actions. */
export function ManagementFrame({
  actions,
  children,
  current,
  summary,
}: ManagementFrameProperties) {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div>
          <Heading as="h1">Gestión</Heading>
          <Muted aria-live="polite" className="mt-2">
            {summary}
          </Muted>
        </div>
        <div className="flex flex-wrap items-center gap-3">{actions}</div>
      </div>
      <SegmentedLinks
        current={current}
        items={sections}
        label="Secciones de gestión"
      />
      {children}
    </>
  )
}
