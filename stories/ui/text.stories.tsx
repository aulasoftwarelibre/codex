import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { Heading, Muted } from '@/components/ui/text'
import { bothThemes } from './both-themes'

const meta = {
  args: { as: 'h1' },
  component: Heading,
  decorators: [bothThemes],
  title: 'UI/Text',
} satisfies Meta<typeof Heading>

export default meta
type Story = StoryObj<typeof meta>

export const Headings: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <Heading as="h1" size="hero">
        Título de un libro
      </Heading>
      <Heading as="h1">Catálogo</Heading>
      <Heading as="h1" size="h1-sm">
        Iniciar sesión
      </Heading>
      <Heading as="h2">Reseñas</Heading>
      <Heading as="h2" size="h2-sm">
        Tus préstamos
      </Heading>
      <Heading as="h3">Denso pero necesario</Heading>
      <Heading as="h3" size="h3-sm">
        Título en una lista
      </Heading>
    </div>
  ),
}

export const MutedText: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      <Muted>36 libros, 28 disponibles</Muted>
      <Muted size="small">Desde el 3 de noviembre de 2026</Muted>
      <Muted size="hint">Solo números, con o sin guiones</Muted>
    </div>
  ),
}
