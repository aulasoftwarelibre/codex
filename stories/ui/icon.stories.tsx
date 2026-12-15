import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { Icon, iconNames } from '@/components/ui/icon'
import { Muted } from '@/components/ui/text'
import { bothThemes } from './both-themes'

const meta = {
  component: Icon,
  decorators: [bothThemes],
  title: 'UI/Icon',
} satisfies Meta<typeof Icon>

export default meta
type Story = StoryObj<typeof meta>

export const All: Story = {
  args: { name: 'search' },
  render: () => (
    <div className="grid grid-cols-4 gap-6">
      {iconNames.map((name) => (
        <div className="flex flex-col items-center gap-2" key={name}>
          <Icon name={name} size={22} />
          <Muted size="hint">{name}</Muted>
        </div>
      ))}
    </div>
  ),
}

export const Sizes: Story = {
  args: { name: 'books' },
  render: (args) => (
    <div className="flex items-center gap-4">
      {[14, 16, 18, 20, 22].map((size) => (
        <Icon {...args} key={size} size={size} />
      ))}
    </div>
  ),
}
