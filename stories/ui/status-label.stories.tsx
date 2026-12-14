import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { StatusLabel } from '@/components/ui/status-label'
import { bothThemes } from './both-themes'

const meta = {
  args: { children: 'Disponible' },
  component: StatusLabel,
  decorators: [bothThemes],
  title: 'UI/StatusLabel',
} satisfies Meta<typeof StatusLabel>

export default meta
type Story = StoryObj<typeof meta>

export const Variants: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <div className="flex gap-3">
        <StatusLabel tone="ok">Disponible</StatusLabel>
        <StatusLabel tone="out">Prestado</StatusLabel>
        <StatusLabel>De baja</StatusLabel>
      </div>
      <div className="flex gap-3">
        <StatusLabel dot={false} tone="ok">
          Administrador
        </StatusLabel>
        <StatusLabel dot={false} tone="out">
          117 días
        </StatusLabel>
        <StatusLabel dot={false}>Socio</StatusLabel>
      </div>
    </div>
  ),
}
