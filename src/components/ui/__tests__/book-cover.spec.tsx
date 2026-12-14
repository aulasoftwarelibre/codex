import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { BookCover } from '@/components/ui/book-cover'

const book = {
  authors: ['David Thomas', 'Andrew Hunt'],
  id: 'book-1',
  title: 'The Pragmatic Programmer',
}

afterEach(cleanup)

describe('BookCover', () => {
  it('draws the title and the first author without an image', () => {
    render(<BookCover book={book} />)

    const cover = screen.getByRole('img', { name: book.title })
    expect(cover.textContent).toBe('The Pragmatic ProgrammerDavid Thomas')
  })

  it('shows only the image when there is one', () => {
    render(<BookCover book={{ ...book, image: '/api/books/book-1/cover' }} />)

    expect(screen.getByRole('img', { name: book.title }).textContent).toBe('')
    expect(document.querySelector('img')?.src).toContain('book-1')
  })

  it('leads to the book', () => {
    render(<BookCover book={book} href="/books/book-1" />)

    expect(
      screen.getByRole('link', { name: book.title }).getAttribute('href'),
    ).toBe('/books/book-1')
  })

  it('shows who has the book', () => {
    render(<BookCover book={book} borrower={{ name: 'Lucía Romero' }} onLoan />)

    expect(screen.getByText('LR')).toBeTruthy()
  })
})
