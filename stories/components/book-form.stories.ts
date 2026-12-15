import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { BookForm } from '@/app/admin/books/components/book-form'

const meta = {
  args: { onCancel: () => {}, onSaved: () => {} },
  component: BookForm,
  title: 'Components/BookForm',
} satisfies Meta<typeof BookForm>

export default meta
type Story = StoryObj<typeof meta>

export const Registering: Story = {}

export const Editing: Story = {
  args: {
    book: {
      authors: ['Robert C. Martin'],
      id: '01HZX0000000000000000000000',
      image: '/images/book.jpeg',
      isbn: '9780132350884',
      title: 'Clean Code',
    },
  },
}
