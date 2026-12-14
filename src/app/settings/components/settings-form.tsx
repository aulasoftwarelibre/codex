import { Card } from '@heroui/react'
import type { ReactNode } from 'react'

interface SettingsFormProperties {
  children: ReactNode
  title: string
}

export function SettingsForm(properties: SettingsFormProperties) {
  const { children, title } = properties

  return (
    <section aria-label={title}>
      <Card className="border-1 border-border p-4">
        <Card.Header className="text-2xl font-bold">
          <h2>{title}</h2>
        </Card.Header>
        <Card.Content className="flex flex-col gap-y-4">
          {children}
        </Card.Content>
      </Card>
    </section>
  )
}
