import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { NoticeBox } from '@/components/ui/notice-box'
import { bothThemes } from './both-themes'

const meta = {
  args: {
    children:
      'Para pedir libros prestados tienes que ser socio. Pregunta en el aula.',
  },
  component: NoticeBox,
  decorators: [bothThemes],
  title: 'UI/NoticeBox',
} satisfies Meta<typeof NoticeBox>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {}

export const Long: Story = {
  args: { children: meta.args.children.repeat(3), className: 'max-w-80' },
}
