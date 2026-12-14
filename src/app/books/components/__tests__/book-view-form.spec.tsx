import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { BookViewForm } from '@/app/books/components/book-view-form'

vi.mock('server-only', () => ({}))
vi.mock('@/core/book/infrastructure/actions/create-book', () => ({
  createBook: vi.fn(),
}))
vi.mock('@/core/book/infrastructure/actions/edit-book', () => ({
  editBook: vi.fn(),
}))
vi.mock('next/navigation', () => ({ redirect: vi.fn() }))

describe('BookViewForm', () => {
  afterEach(cleanup)

  it('should ask for a cover file instead of a cover URL', () => {
    render(<BookViewForm />)

    const cover = screen.getByLabelText('Portada') as HTMLInputElement
    expect(cover.type).toBe('file')
    expect(cover.required).toBe(false)
    expect(screen.queryByPlaceholderText('Imagen')).toBeNull()
  })

  it('should offer to replace the current cover when editing', () => {
    render(
      <BookViewForm
        book={{
          authors: ['Jane Doe'],
          id: 'id',
          image: '/images/book.jpeg',
          title: 'A book',
        }}
      />,
    )

    expect(screen.getByText(/cambiar la portada actual/)).toBeTruthy()
  })

  it('should open filled in with what the lookup found', () => {
    render(
      <BookViewForm
        prefill={{
          authors: 'Jane Doe',
          coverUrl: 'https://covers.openlibrary.org/b/id/1-L.jpg',
          isbn: '9780306406157',
          title: 'A book',
        }}
      />,
    )

    expect(
      (screen.getByPlaceholderText('Título') as HTMLInputElement).value,
    ).toBe('A book')
    expect(
      (screen.getByPlaceholderText('Autores') as HTMLInputElement).value,
    ).toBe('Jane Doe')
    expect(
      (screen.getByPlaceholderText('ISBN') as HTMLInputElement).value,
    ).toBe('9780306406157')
    expect(screen.getByAltText('Portada encontrada').getAttribute('src')).toBe(
      'https://covers.openlibrary.org/b/id/1-L.jpg',
    )
  })

  it('should let a book be registered without ISBN', () => {
    render(<BookViewForm />)

    const isbn = screen.getByPlaceholderText('ISBN') as HTMLInputElement
    expect(isbn.required).toBe(false)
    expect(isbn.value).toBe('')
    expect(screen.queryByAltText('Portada encontrada')).toBeNull()
  })

  it('should not ask for an ISBN when editing', () => {
    render(
      <BookViewForm
        book={{
          authors: ['Jane Doe'],
          id: 'id',
          image: '/images/book.jpeg',
          title: 'A book',
        }}
      />,
    )

    expect(screen.queryByPlaceholderText('ISBN')).toBeNull()
  })
})
