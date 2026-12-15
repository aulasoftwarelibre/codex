import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { ProfileForm } from '@/app/settings/components/profile-form'
import { bothThemes } from '../ui/both-themes'

const meta = {
  component: ProfileForm,
  decorators: [bothThemes],
  title: 'Components/ProfileForm',
} satisfies Meta<typeof ProfileForm>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {
  args: {
    deleteAccount: async (previousState) => previousState,
    openLoans: 0,
    signOut: async () => {},
    user: {
      email: 'jane.doe@example.org',
      id: '1',
      image: '',
      name: 'Jane Doe',
      roles: ['ROLE_USER', 'ROLE_MEMBER', 'ROLE_ADMIN'],
    },
  },
}
