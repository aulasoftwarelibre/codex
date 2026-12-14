import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { BookViewForm } from '@/app/books/components/book-view-form'
import { createBook } from '@/core/book/infrastructure/actions/create-book'
import { FormResponse } from '@/lib/zod/form-response'

vi.mock('server-only', () => ({}))
vi.mock('@/core/book/infrastructure/actions/create-book', () => ({
  createBook: vi.fn(),
}))
vi.mock('@/core/book/infrastructure/actions/edit-book', () => ({
  editBook: vi.fn(),
}))
vi.mock('next/navigation', () => ({ redirect: vi.fn() }))

function choosePhoto(bytes: number) {
  const file = new File([new Uint8Array(bytes)], 'photo.heic', {
    type: 'image/heic',
  })
  const transfer = new DataTransfer()
  transfer.items.add(file)
  ;(screen.getByLabelText('Portada') as HTMLInputElement).files = transfer.files
}

function send() {
  fireEvent.click(screen.getByRole('button', { name: 'Enviar' }))
}

describe('BookViewForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubGlobal('createImageBitmap', () =>
      Promise.reject(new Error('undecodable')),
    )
  })
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('should reject a large photo it cannot shrink, keeping the form', async () => {
    render(<BookViewForm />)
    fireEvent.change(screen.getByPlaceholderText('Título'), {
      target: { value: 'A typed title' },
    })
    choosePhoto(2.5 * 1024 * 1024)

    send()

    await screen.findByText(/demasiado grande/)
    expect(createBook).not.toHaveBeenCalled()
    expect(screen.getByDisplayValue('A typed title')).toBeTruthy()
  })

  it('should send the form with its photo inside a transition', async () => {
    const consoleError = vi.spyOn(console, 'error').mockReturnValue()
    vi.mocked(createBook).mockImplementation(async (previous) =>
      FormResponse.custom(['cover'], 'Server message', previous.data),
    )
    render(<BookViewForm />)
    choosePhoto(2000)

    send()

    await screen.findByText('Server message')
    const sent = vi.mocked(createBook).mock.calls[0]?.[1].get('cover')
    expect((sent as File).size).toBe(2000)
    expect(consoleError).not.toHaveBeenCalledWith(
      expect.stringContaining('outside of a transition'),
    )
  })

  it('should stay pending until the book is saved', async () => {
    let finish = () => {}
    vi.mocked(createBook).mockImplementation(
      (previous) =>
        new Promise((resolve) => {
          finish = () =>
            resolve(FormResponse.custom(['cover'], 'Done', previous.data))
        }),
    )
    render(<BookViewForm />)

    send()

    await waitFor(() => expect(createBook).toHaveBeenCalled())
    const button = screen.getByRole('button', { name: /Enviar/ })
    expect(button.getAttribute('data-pending')).toBe('true')
    finish()
    await screen.findByText('Done')
    expect(button.getAttribute('data-pending')).toBeNull()
  })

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
