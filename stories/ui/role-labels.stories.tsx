import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { RoleLabels } from '@/components/ui/role-labels'
import { bothThemes } from './both-themes'

const meta = {
  component: RoleLabels,
  decorators: [bothThemes],
  title: 'UI/RoleLabels',
} satisfies Meta<typeof RoleLabels>

export default meta
type Story = StoryObj<typeof meta>

export const Member: Story = { args: { roles: ['ROLE_USER', 'ROLE_MEMBER'] } }

export const Admin: Story = { args: { roles: ['ROLE_USER', 'ROLE_ADMIN'] } }

export const Both: Story = {
  args: { roles: ['ROLE_USER', 'ROLE_MEMBER', 'ROLE_ADMIN'] },
}
