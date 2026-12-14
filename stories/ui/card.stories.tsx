import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { Card } from '@/components/ui/card'
import { Heading, Muted } from '@/components/ui/text'
import { bothThemes } from './both-themes'

const meta = {
  component: Card,
  decorators: [bothThemes],
  title: 'UI/Card',
} satisfies Meta<typeof Card>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {
  render: () => (
    <Card as="section" className="p-6">
      <Heading as="h2">Ningún libro coincide</Heading>
      <Muted>Prueba con otro título o quita algún filtro.</Muted>
    </Card>
  ),
}
