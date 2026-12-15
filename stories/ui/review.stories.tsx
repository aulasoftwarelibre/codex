import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { Button } from '@/components/ui/button'
import { Review } from '@/components/ui/review'
import { bothThemes } from './both-themes'

const meta = {
  args: {
    author: { name: 'Álvaro Pineda' },
    date: '2 de septiembre de 2026',
    score: 4,
    text: 'Algunos textos se repiten entre sí. Aun así, es la referencia cuando alguien pregunta por las cuatro libertades.',
    title: 'Denso pero necesario',
  },
  component: Review,
  decorators: [bothThemes],
  title: 'UI/Review',
} satisfies Meta<typeof Review>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {}

export const WithActions: Story = {
  args: {
    actions: (
      <Button size="sm" variant="bad">
        Eliminar
      </Button>
    ),
  },
}
