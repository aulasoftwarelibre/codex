'use client'

import { Card, Tabs } from '@heroui/react'
import type { ReactNode } from 'react'

interface SettingTab {
  target: string
  title: string
}

interface SettingsTemplateProperties {
  children: ReactNode
  pathname: string
  tabs: SettingTab[]
}

export function SettingsTemplate(properties: SettingsTemplateProperties) {
  const { children, pathname, tabs } = properties
  return (
    <Card className="flex w-full flex-col gap-2 p-1">
      <Card.Header>
        <div className="h1 text-2xl font-bold">Ajustes de usuario</div>
      </Card.Header>
      <Card.Content className="overflow-hidden">
        <Tabs selectedKey={pathname}>
          <Tabs.ListContainer className="w-full">
            <Tabs.List aria-label="Options">
              {tabs.map(({ target, title }) => (
                <Tabs.Tab
                  className="max-w-fit"
                  href={`/settings/${target}`}
                  id={`/settings/${target}`}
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
      </Card.Content>
    </Card>
  )
}
