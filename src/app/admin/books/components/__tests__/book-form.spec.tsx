import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { BookForm } from '@/app/admin/books/components/book-form'
import { notifySuccess } from '@/components/ui/notices'
import { createBook } from '@/core/book/infrastructure/actions/create-book'
import { editBook } from '@/core/book/infrastructure/actions/edit-book'
import { lookupBook } from '@/core/book/infrastructure/actions/lookup-book'
import { restoreBook } from '@/core/book/infrastructure/actions/withdraw-book'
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
vi.mock('@/core/book/infrastructure/actions/withdraw-book', () => ({
  restoreBook: vi.fn(),
  withdrawBook: vi.fn(),
}))
vi.mock('@/components/ui/notices', () => ({
  notifyError: vi.fn(),
  notifySuccess: vi.fn(),
}))

const ISBN = '9780306406157'
const book = {
  authors: ['Jane Doe'],
  id: 'book-id',
  image: '/images/book.jpeg',
  isbn: ISBN,
  title: 'A book',
}

const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label)

function choosePhoto(bytes: number) {
  const file = new File([new Uint8Array(bytes)], 'photo.heic', {
    type: 'image/heic',
  })
  const transfer = new DataTransfer()
  transfer.items.add(file)
  field('Portada').files = transfer.files
}

function send() {
  fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))
}

const sent = (action: typeof createBook | typeof editBook) =>
  vi.mocked(action).mock.calls[0]?.[1] ?? new FormData()

describe('BookForm', () => {
  const onCancel = vi.fn()
  const onSaved = vi.fn()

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
    render(<BookForm onCancel={onCancel} onSaved={onSaved} />)
    fireEvent.change(field('Título'), { target: { value: 'A typed title' } })
    choosePhoto(2.5 * 1024 * 1024)

    send()

    await screen.findByText(/demasiado grande/)
    expect(createBook).not.toHaveBeenCalled()
    expect(field('Título').value).toBe('A typed title')
  })

  it('should send the form with its photo inside a transition', async () => {
    const consoleError = vi.spyOn(console, 'error').mockReturnValue()
    vi.mocked(createBook).mockImplementation(async (previous) =>
      FormResponse.custom(['cover'], 'Server message', previous.data),
    )
    render(<BookForm onCancel={onCancel} onSaved={onSaved} />)
    choosePhoto(2000)

    send()

    await screen.findByText('Server message')
    expect((sent(createBook).get('cover') as File).size).toBe(2000)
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
    render(<BookForm onCancel={onCancel} onSaved={onSaved} />)

    send()

    await waitFor(() => expect(createBook).toHaveBeenCalled())
    const button = screen.getByRole('button', { name: /Guardar/ })
    expect(button.getAttribute('data-pending')).toBe('true')
    finish()
    await screen.findByText('Done')
    expect(button.getAttribute('data-pending')).toBeNull()
  })

  it('should ask for a cover file that is optional', () => {
    render(<BookForm onCancel={onCancel} onSaved={onSaved} />)

    expect(field('Portada').type).toBe('file')
    expect(field('Portada').required).toBe(false)
  })

  it('should let a book be registered without ISBN', async () => {
    vi.mocked(createBook).mockResolvedValue(
      FormResponse.success({ authors: '', id: 'new-id', title: '' }, 'Creado'),
    )
    render(<BookForm onCancel={onCancel} onSaved={onSaved} />)

    send()

    await waitFor(() => expect(onSaved).toHaveBeenCalled())
    expect(sent(createBook).get('isbn')).toBe('')
    expect(notifySuccess).toHaveBeenCalledWith('Creado')
  })

  it('should open filled in with the book and send its corrected ISBN', async () => {
    vi.mocked(editBook).mockResolvedValue(
      FormResponse.success({ authors: '', id: book.id, title: '' }),
    )
    render(<BookForm book={book} onCancel={onCancel} onSaved={onSaved} />)
    expect(field('ISBN').value).toBe(ISBN)
    expect(field('Título').value).toBe('A book')
    expect(field('Autores').value).toBe('Jane Doe')

    await userEvent.clear(field('ISBN'))
    await userEvent.type(field('ISBN'), '9791032300039')
    send()

    await waitFor(() => expect(editBook).toHaveBeenCalled())
    expect(sent(editBook).get('isbn')).toBe('9791032300039')
    expect(sent(editBook).get('id')).toBe(book.id)
    expect(createBook).not.toHaveBeenCalled()
  })

  it('should show an ISBN that belongs to another book next to the field', async () => {
    vi.mocked(editBook).mockImplementation(async (previous) =>
      FormResponse.custom(
        ['isbn'],
        'Ya existe otro libro con este ISBN.',
        previous.data,
      ),
    )
    render(<BookForm book={book} onCancel={onCancel} onSaved={onSaved} />)
    await userEvent.type(field('Título'), ' corrected')

    send()

    await screen.findByText('Ya existe otro libro con este ISBN.')
    expect(field('ISBN').getAttribute('aria-invalid')).toBe('true')
    expect(field('Título').value).toBe('A book corrected')
    expect(onSaved).not.toHaveBeenCalled()
  })

  it('should fill in the form with what the lookup found', async () => {
    vi.mocked(lookupBook).mockResolvedValue(
      FormResponse.success({
        authors: 'John Doe',
        coverUrl: 'https://covers.openlibrary.org/b/id/1-L.jpg',
        isbn: ISBN,
        title: 'Found title',
      }),
    )
    vi.mocked(createBook).mockImplementation(async (previous) =>
      FormResponse.custom(['general'], 'Stop', previous.data),
    )
    render(<BookForm onCancel={onCancel} onSaved={onSaved} />)
    await userEvent.type(field('ISBN'), ISBN)

    await userEvent.click(screen.getByRole('button', { name: 'Buscar datos' }))

    await waitFor(() => expect(field('Título').value).toBe('Found title'))
    expect(field('Autores').value).toBe('John Doe')
    expect(vi.mocked(lookupBook).mock.calls[0]?.[1].get('isbn')).toBe(ISBN)
    expect(createBook).not.toHaveBeenCalled()
    send()
    await waitFor(() => expect(createBook).toHaveBeenCalled())
    expect(sent(createBook).get('coverUrl')).toBe(
      'https://covers.openlibrary.org/b/id/1-L.jpg',
    )
  })

  it('should look up the ISBN of the book being edited', async () => {
    vi.mocked(lookupBook).mockResolvedValue(
      FormResponse.success({
        authors: '',
        coverUrl: '',
        isbn: ISBN,
        title: '',
      }),
    )
    render(<BookForm book={book} onCancel={onCancel} onSaved={onSaved} />)

    await userEvent.click(screen.getByRole('button', { name: 'Buscar datos' }))

    await waitFor(() => expect(lookupBook).toHaveBeenCalled())
    expect(vi.mocked(lookupBook).mock.calls[0]?.[1].get('id')).toBe(book.id)
  })

  it('should keep what was typed when the lookup finds nothing', async () => {
    vi.mocked(lookupBook).mockResolvedValue(
      FormResponse.success({
        authors: '',
        coverUrl: '',
        isbn: ISBN,
        title: '',
      }),
    )
    render(<BookForm onCancel={onCancel} onSaved={onSaved} />)
    await userEvent.type(field('ISBN'), ISBN)
    await userEvent.type(field('Título'), 'Typed title')
    await userEvent.type(field('Autores'), 'Typed author')

    await userEvent.click(screen.getByRole('button', { name: 'Buscar datos' }))

    await screen.findByText('No hemos encontrado datos para este ISBN.')
    expect(field('Título').value).toBe('Typed title')
    expect(field('Autores').value).toBe('Typed author')
  })

  it('should show next to the field that the ISBN belongs to another book', async () => {
    vi.mocked(lookupBook).mockResolvedValue(
      FormResponse.success({ bookId: 'other', isbn: ISBN }),
    )
    render(<BookForm onCancel={onCancel} onSaved={onSaved} />)
    await userEvent.type(field('ISBN'), ISBN)

    await userEvent.click(screen.getByRole('button', { name: 'Buscar datos' }))

    await screen.findByText('Ya existe otro libro con este ISBN.')
    expect(field('ISBN').getAttribute('aria-invalid')).toBe('true')
  })

  it('should offer to restore the withdrawn book that has the ISBN', async () => {
    vi.mocked(lookupBook).mockResolvedValue(
      FormResponse.success({ bookId: 'gone', isbn: ISBN, withdrawn: true }),
    )
    vi.mocked(restoreBook).mockResolvedValue(
      FormResponse.success({ bookId: 'gone' }, 'El libro se ha restaurado.'),
    )
    render(<BookForm onCancel={onCancel} onSaved={onSaved} />)
    await userEvent.type(field('ISBN'), ISBN)

    await userEvent.click(screen.getByRole('button', { name: 'Buscar datos' }))
    await screen.findByText('Este libro está dado de baja.')
    await userEvent.click(screen.getByRole('button', { name: 'Restaurar' }))

    expect(vi.mocked(restoreBook).mock.calls[0]?.[1].get('bookId')).toBe('gone')
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith('gone'))
  })

  it('should show an invalid ISBN in the lookup next to the field', async () => {
    vi.mocked(lookupBook).mockResolvedValue(
      FormResponse.custom(['isbn'], 'El ISBN no es válido.', { isbn: '123' }),
    )
    render(<BookForm onCancel={onCancel} onSaved={onSaved} />)
    await userEvent.type(field('ISBN'), '123')
    await userEvent.type(field('Título'), 'Typed title')

    await userEvent.click(screen.getByRole('button', { name: 'Buscar datos' }))

    await screen.findByText('El ISBN no es válido.')
    expect(field('Título').value).toBe('Typed title')
  })

  it('should cancel without saving', async () => {
    render(<BookForm book={book} onCancel={onCancel} onSaved={onSaved} />)

    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(onCancel).toHaveBeenCalledOnce()
    expect(editBook).not.toHaveBeenCalled()
  })
})
