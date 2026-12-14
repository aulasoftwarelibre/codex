import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { Switch } from '@/components/ui/switch'
import { FormResponse } from '@/lib/zod/form-response'
import { bothThemes } from './both-themes'

const meta = {
  component: Switch,
  decorators: [bothThemes],
  title: 'UI/Switch',
} satisfies Meta<typeof Switch>

export default meta
type Story = StoryObj<typeof meta>

export const Row: Story = {
  args: { label: 'Socio' },
  render: () => (
    <div className="flex w-80 flex-col gap-4">
      <Switch
        defaultSelected
        hint="Puede pedir libros prestados"
        label="Socio"
      />
      <Switch
        hint="Gestiona catálogo, usuarios y préstamos"
        label="Administrador"
      />
      <Switch isDisabled label="Desactivado" />
      <Switch
        label="Administrador"
        name="admin"
        state={FormResponse.custom(
          ['admin'],
          'Codex necesita al menos un administrador.',
          {},
        )}
      />
    </div>
  ),
}

export const InLists: Story = {
  args: { label: 'Socio' },
  render: () => (
    <div className="flex items-center gap-6">
      <Switch label="Socio" of="Noelia Vargas" variant="compact" />
      <Switch defaultSelected label="Socio" of="Lucía Romero" variant="bare" />
    </div>
  ),
}
