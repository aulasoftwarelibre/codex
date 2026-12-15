import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { Avatar } from '@/components/ui/avatar'
import { bothThemes } from './both-themes'

const meta = {
  args: { email: 'marta@example.org', name: 'Marta Cabello' },
  component: Avatar,
  decorators: [bothThemes],
  render: (args) => (
    <div className="flex items-center gap-4">
      <Avatar {...args} size="s" />
      <Avatar {...args} />
      <Avatar {...args} size="l" />
    </div>
  ),
  title: 'UI/Avatar',
} satisfies Meta<typeof Avatar>

export default meta
type Story = StoryObj<typeof meta>

export const Picture: Story = { args: { image: '/images/book.jpeg' } }

export const Initials: Story = {}

export const WithoutName: Story = { args: { name: null } }

export const PictureNotFound: Story = {
  args: { image: '/images/missing.png' },
}

export const WithIcon: Story = { args: { icon: 'mail' } }
