'use client'

import { Card, Tabs } from '@heroui/react'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

export default function Layout({ children }: { children: ReactNode }) {
  const pathname = usePathname()

  return (
    <Card className="flex w-full flex-col gap-2 p-1">
      <Card.Header>
        <div className="h1 text-2xl font-bold">Gestión de usuarios</div>
      </Card.Header>
      <Card.Content className="overflow-hidden">
        <Tabs selectedKey={pathname}>
          <Tabs.ListContainer className="w-full">
            <Tabs.List aria-label="Options">
              <Tabs.Tab
                className="max-w-fit"
                href="/admin/users"
                id="/admin/users"
              >
                Usuarios
                <Tabs.Indicator />
              </Tabs.Tab>
            </Tabs.List>
          </Tabs.ListContainer>
        </Tabs>
        <div className="mt-4">{children}</div>
      </Card.Content>
    </Card>
  )
}
