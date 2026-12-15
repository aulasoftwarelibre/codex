import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { Button } from '@/components/ui/button'
import { Row, Rows } from '@/components/ui/rows'
import { bothThemes } from './both-themes'

const meta = {
  component: Rows,
  decorators: [bothThemes],
  title: 'UI/Rows',
} satisfies Meta<typeof Rows>

export default meta
type Story = StoryObj<typeof meta>

export const Plain: Story = {
  args: { children: null },
  render: () => (
    <div className="w-100">
      <Rows label="Llaves de acceso">
        <Row detail="Añadida el 3 de marzo de 2026" title="Chrome en Android" />
        <Row
          detail="Añadida el 20 de noviembre de 2026"
          title="Safari en Mac"
        />
      </Rows>
    </div>
  ),
}

export const WithActions: Story = {
  args: { children: null },
  render: () => (
    <div className="w-100">
      <Rows>
        <Row
          actions={
            <Button size="sm" variant="alt">
              Cambiar nombre
            </Button>
          }
          detail="Añadida el 3 de marzo de 2026"
          title="Chrome en Android"
        />
      </Rows>
    </div>
  ),
}
