import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { BookCover } from '@/components/ui/book-cover'
import { FileField } from '@/components/ui/file-field'
import { bothThemes } from './both-themes'

const meta = {
  args: {
    accept: 'image/*',
    buttonLabel: 'Cambiar',
    hint: 'JPEG, PNG o WebP, o una foto hecha con el móvil',
    label: 'Portada',
    media: (
      <BookCover
        book={{ authors: ['Robert C. Martin'], id: 'b1', title: 'Clean Code' }}
      />
    ),
    name: 'cover',
  },
  component: FileField,
  decorators: [bothThemes],
  title: 'UI/FileField',
} satisfies Meta<typeof FileField>

export default meta
type Story = StoryObj<typeof meta>

export const WithPreview: Story = {}

export const WithoutPreview: Story = { args: { media: undefined } }

export const WithError: Story = {
  args: { error: 'La portada debe ser una imagen JPEG, PNG o WebP.' },
}
