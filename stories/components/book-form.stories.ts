import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { BookViewForm } from '@/app/books/components/book-view-form'

const meta = {
  component: BookViewForm,
  title: 'Components/BookForm',
} satisfies Meta<typeof BookViewForm>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {
  args: {},
}

export const Editing: Story = {
  args: {
    book: {
      authors: ['Jane Doe'],
      id: '01HZX0000000000000000000000',
      image: '/images/book.jpeg',
      title: 'A book',
    },
  },
}
