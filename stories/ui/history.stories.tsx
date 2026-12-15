import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { History } from '@/components/ui/history'
import { bothThemes } from './both-themes'

const meta = {
  args: {
    entries: [
      {
        current: true,
        detail: '3 nov 2026 → sigue prestado',
        id: '1',
        title: 'Lucía Romero',
      },
      { detail: '12 may 2026 → 30 jun 2026', id: '2', title: 'Íñigo Serrano' },
      { detail: '9 ene 2026 → 2 mar 2026', id: '3', title: 'Marta Cabello' },
    ],
  },
  component: History,
  decorators: [bothThemes],
  title: 'UI/History',
} satisfies Meta<typeof History>

export default meta
type Story = StoryObj<typeof meta>

export const OnLoan: Story = {}

export const Returned: Story = {
  args: {
    entries: [
      { detail: '12 may 2026 → 30 jun 2026', id: '2', title: 'Íñigo Serrano' },
    ],
  },
}
