import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { BottomBar } from '@/app/components/bottom-bar'
import { Footer } from '@/app/components/footer'
import { Header } from '@/app/components/header'

const person = {
  email: 'marta.cabello@example.org',
  id: 'marta',
  image: '',
  name: 'Marta Cabello',
}

const meta = {
  component: Header,
  parameters: {
    layout: 'fullscreen',
    nextjs: { appDirectory: true, navigation: { pathname: '/books' } },
  },
  args: { signOut: async () => {} },
  render: ({ signOut, user }) => (
    <div className="frame">
      <Header signOut={signOut} user={user} />
      <div className="frame-in" />
      <Footer />
      <BottomBar user={user} />
    </div>
  ),
  title: 'Components/Header',
} satisfies Meta<typeof Header>

export default meta
type Story = StoryObj<typeof meta>

/** With the bottom bar at phone width. Change the theme in the toolbar. */
export const Visitor: Story = {}

export const User: Story = {
  args: { user: { ...person, roles: ['ROLE_USER'] } },
}

export const Member: Story = {
  args: { user: { ...person, roles: ['ROLE_USER', 'ROLE_MEMBER'] } },
}

export const Admin: Story = {
  args: {
    user: { ...person, roles: ['ROLE_USER', 'ROLE_MEMBER', 'ROLE_ADMIN'] },
  },
}
