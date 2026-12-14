import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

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
})
