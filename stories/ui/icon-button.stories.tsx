import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { IconButton, IconLinkButton } from '@/components/ui/button'
import { bothThemes } from './both-themes'

const meta = {
  component: IconButton,
  decorators: [bothThemes],
  title: 'UI/IconButton',
} satisfies Meta<typeof IconButton>

export default meta
type Story = StoryObj<typeof meta>

export const Variants: Story = {
  args: { icon: 'close', label: 'Cerrar' },
  render: (args) => (
    <div className="flex gap-3">
      <IconButton {...args} />
      <IconButton {...args} isDisabled />
      <IconLinkButton href="#" icon="scan" label="Escanear código de barras" />
    </div>
  ),
}
