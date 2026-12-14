import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { BookRegistration } from '@/app/books/components/book-registration'
import { lookupBook } from '@/core/book/infrastructure/actions/lookup-book'
import { FormResponse } from '@/lib/zod/form-response'

vi.mock('server-only', () => ({}))
vi.mock('@/core/book/infrastructure/actions/create-book', () => ({
  createBook: vi.fn(),
}))
vi.mock('@/core/book/infrastructure/actions/edit-book', () => ({
  editBook: vi.fn(),
}))
vi.mock('@/core/book/infrastructure/actions/lookup-book', () => ({
  lookupBook: vi.fn(),
}))
const redirect = vi.hoisted(() => vi.fn())
vi.mock('next/navigation', () => ({ redirect }))
vi.mock('@/components/form/toast', () => ({ showToast: vi.fn() }))

function search(isbn: string) {
  const form = screen.getByTestId('isbn-form')
  fireEvent.change(within(form).getByPlaceholderText('ISBN'), {
    target: { value: isbn },
  })
  fireEvent.submit(form)
}

describe('BookRegistration', () => {
  beforeEach(() => vi.clearAllMocks())
  afterEach(cleanup)

  it('should offer the manual form from the start', () => {
    render(<BookRegistration />)

    expect(screen.getByPlaceholderText('Título')).toBeTruthy()
  })

  it('should fill the form with what was found for the ISBN', async () => {
    vi.mocked(lookupBook).mockResolvedValue(
      FormResponse.success({
        authors: 'Jane Doe',
        coverUrl: '',
        isbn: '9780306406157',
        title: 'A book',
      }),
    )
    render(<BookRegistration />)

    search('9780306406157')

    await waitFor(() =>
      expect(
        (screen.getByPlaceholderText('Título') as HTMLInputElement).value,
      ).toBe('A book'),
    )
    expect(redirect).not.toHaveBeenCalled()
  })

  it('should go to the book when the ISBN is already registered', async () => {
    vi.mocked(lookupBook).mockResolvedValue(
      FormResponse.success({ bookId: 'book-id', isbn: '9780306406157' }),
    )
    render(<BookRegistration />)

    search('9780306406157')

    await waitFor(() => expect(redirect).toHaveBeenCalledWith('/books/book-id'))
  })
})
