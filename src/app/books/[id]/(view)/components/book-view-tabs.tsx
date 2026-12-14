'use client'

import { Tabs } from '@heroui/react'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

const TABS = [
  {
    target: 'reviews',
    title: 'Reseñas',
  },
  {
    target: 'loans',
    title: 'Préstamos',
  },
] as ViewTab[]

interface ViewTab {
  target: string
  title: string
}

interface ViewTabsProperties {
  children: ReactNode
  id: string
}

export function BookViewTabs({ children, id }: ViewTabsProperties) {
  const pathname = usePathname()

  return (
    <>
      <Tabs selectedKey={pathname}>
        <Tabs.ListContainer className="w-full">
          <Tabs.List aria-label="Opciones">
            {TABS.map(({ target, title }) => (
              <Tabs.Tab
                className="max-w-fit"
                href={`/books/${id}/${target}`}
                id={`/books/${id}/${target}`}
                key={target}
              >
                {title}
                <Tabs.Indicator />
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </Tabs.ListContainer>
      </Tabs>
      <div className="mt-4">{children}</div>
    </>
  )
}
