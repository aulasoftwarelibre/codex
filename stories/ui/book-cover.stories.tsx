import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { BookCover, MiniCover } from '@/components/ui/book-cover'
import { coverDesign } from '@/components/ui/cover-design'
import { bothThemes } from './both-themes'

const book = {
  authors: ['Harold Abelson', 'Gerald Jay Sussman'],
  id: 'book-1',
  title: 'Structure and Interpretation of Computer Programs',
}

const meta = {
  args: { book },
  component: BookCover,
  decorators: [bothThemes],
  title: 'UI/BookCover',
} satisfies Meta<typeof BookCover>

export default meta
type Story = StoryObj<typeof meta>

const drawn = Array.from({ length: 10 * 4 }, (_, index) => {
  const layout = Math.floor(index / 10)
  const palette = index % 10
  for (let seed = 0; ; seed++) {
    const design = coverDesign(`book-${seed}`)
    if (design.layout === layout && design.palette === palette)
      return `book-${seed}`
  }
})

export const EveryDesign: Story = {
  render: () => (
    <div className="grid grid-cols-5 gap-4">
      {drawn.map((id) => (
        <BookCover
          book={{ ...book, id, title: 'Programming Pearls' }}
          className="w-full"
          key={id}
        />
      ))}
    </div>
  ),
}

const layouts = [0, 11, 22, 33].map((index) => drawn[index] ?? '')

const titles = [
  'Code',
  book.title,
  'Elektroencephalographisches Datenverarbeitungshandbuch',
  'Operating Systems: Three Easy Pieces. A Practical and Conceptual Introduction to Virtualization, Concurrency, and Persistence for Students',
]

export const LongTitles: Story = {
  render: () => (
    <div className="grid grid-cols-4 gap-4">
      {titles.flatMap((title) =>
        layouts.map((id) => (
          <BookCover
            book={{
              ...book,
              authors: ['Remzi Arpaci-Dusseau'],
              id,
              title,
            }}
            className="w-38"
            key={title + id}
          />
        )),
      )}
    </div>
  ),
}

export const Image: Story = {
  args: {
    book: { ...book, image: '/images/book.jpeg' },
    className: 'w-40',
  },
}

export const OnLoan: Story = {
  render: () => (
    <div className="flex gap-4">
      <BookCover book={book} className="w-40" href="#" onLoan />
      <BookCover
        book={book}
        borrower={{ name: 'Lucía Romero' }}
        className="w-40"
        href="#"
        onLoan
      />
    </div>
  ),
}

export const Mini: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      {drawn.slice(0, 10).map((id) => (
        <MiniCover book={{ id }} key={id} />
      ))}
      <MiniCover
        book={{ id: 'book', image: '/images/book.jpeg' }}
        className="h-13 w-9"
      />
    </div>
  ),
}
