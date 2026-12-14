import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ScanScreen } from '@/app/scan/components/scan-screen'
import type { BookResponse } from '@/core/book/dto/responses/book.response'
import { createBook } from '@/core/book/infrastructure/actions/create-book'
import {
  type ScanResolution,
  scanBook,
} from '@/core/book/infrastructure/actions/scan-book'
import { loanAction } from '@/core/loan/infrastructure/actions/loan-actions'
import { FormResponse } from '@/lib/zod/form-response'

vi.mock('server-only', () => ({}))
vi.mock('@/core/book/infrastructure/actions/scan-book', () => ({
  scanBook: vi.fn(),
}))
vi.mock('@/core/loan/infrastructure/actions/loan-actions', () => ({
  loanAction: vi.fn(),
}))
vi.mock('@/core/book/infrastructure/actions/create-book', () => ({
  createBook: vi.fn(),
}))
vi.mock('@/core/book/infrastructure/actions/edit-book', () => ({
  editBook: vi.fn(),
}))
vi.mock('@/components/ui/notices', () => ({
  notifyError: vi.fn(),
  notifySuccess: vi.fn(),
}))
vi.mock('next/navigation', () => ({ redirect: vi.fn() }))
vi.mock('@/app/scan/components/barcode-scanner', () => ({
  BarcodeScanner: ({
    onCode,
    searching,
  }: {
    onCode: (isbn: string) => void
    searching?: string
  }) => (
    <>
      <button onClick={() => onCode('9780306406157')} type="button">
        camera-reads-code
      </button>
      {searching && <p>searching-{searching}</p>}
    </>
  ),
}))

const book = {
  authors: ['Jane Doe'],
  id: 'book-id',
  image: '/images/book.jpeg',
  title: 'A book',
} as BookResponse

const loanedBook = {
  ...book,
  loan: {
    id: 'loan-id',
    startsAt: new Date(),
    user: { id: 'u', image: '', name: 'Ana Borrower' },
  },
} as BookResponse

function type(isbn: string) {
  fireEvent.change(screen.getByPlaceholderText('ISBN'), {
    target: { value: isbn },
  })
  fireEvent.submit(screen.getByTestId('scan-isbn-form'))
}

const otherBook = { ...book, id: 'other-id', title: 'Other book' }

function pendingScans() {
  const answers: ((resolution: ScanResolution) => void)[] = []
  vi.mocked(scanBook).mockImplementation(
    () => new Promise((resolve) => answers.push(resolve)),
  )
  return async (index: number, resolution: ScanResolution) =>
    act(async () => answers[index]?.(resolution))
}

describe('ScanScreen', () => {
  beforeEach(() => vi.clearAllMocks())
  afterEach(cleanup)

  it('should show the book and change nothing until confirmed', async () => {
    vi.mocked(scanBook).mockResolvedValue({ book, kind: 'borrow' })
    render(<ScanScreen />)

    type('9780306406157')

    await screen.findByText('A book')
    expect(loanAction).not.toHaveBeenCalled()
  })

  it('should vibrate once and show the code while searching', async () => {
    const vibrate = vi.fn()
    Object.defineProperty(navigator, 'vibrate', {
      configurable: true,
      value: vibrate,
    })
    const answer = pendingScans()
    render(<ScanScreen />)

    fireEvent.click(screen.getByText('camera-reads-code'))
    fireEvent.click(screen.getByText('camera-reads-code'))

    await screen.findByText('searching-9780306406157')
    expect(vibrate).toHaveBeenCalledOnce()

    await answer(0, { kind: 'invalid' })
    expect(screen.queryByText('searching-9780306406157')).toBeNull()
    Reflect.deleteProperty(navigator, 'vibrate')
  })

  it('should borrow once confirmed and show the result', async () => {
    vi.mocked(scanBook).mockResolvedValue({ book, kind: 'borrow' })
    vi.mocked(loanAction).mockResolvedValue(
      FormResponse.success(
        { action: 'loan', bookId: 'book-id' },
        'Libro marcado como prestado.',
      ),
    )
    render(<ScanScreen />)

    type('9780306406157')
    fireEvent.click(
      await screen.findByRole('button', { name: 'Pedir prestado' }),
    )

    await screen.findByText('Libro marcado como prestado.')
    const data = vi.mocked(loanAction).mock.calls[0]?.[1]
    expect(data?.get('action')).toBe('loan')
    expect(data?.get('bookId')).toBe('book-id')
  })

  it('should return your own book', async () => {
    vi.mocked(scanBook).mockResolvedValue({ book: loanedBook, kind: 'return' })
    vi.mocked(loanAction).mockResolvedValue(
      FormResponse.success(
        { action: 'return', bookId: 'book-id' },
        'Libro marcado como devuelto.',
      ),
    )
    render(<ScanScreen />)

    type('9780306406157')
    fireEvent.click(await screen.findByRole('button', { name: 'Devolver' }))

    await screen.findByText('Libro marcado como devuelto.')
    expect(vi.mocked(loanAction).mock.calls[0]?.[1].get('action')).toBe(
      'return',
    )
  })

  it('should word a return on behalf of someone else differently', async () => {
    vi.mocked(scanBook).mockResolvedValue({
      book: loanedBook,
      kind: 'return-on-behalf',
    })
    render(<ScanScreen />)

    type('9780306406157')

    expect((await screen.findAllByText(/Ana Borrower/)).length).toBeGreaterThan(
      0,
    )
    expect(
      screen.getByRole('button', {
        name: 'Devolver en nombre de su prestatario',
      }),
    ).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Devolver' })).toBeNull()
  })

  it.each([
    ['not-in-catalog', 'no está en el catálogo'],
    ['only-members', 'Solo los socios'],
    ['already-loaned', 'ya está prestado'],
  ] as const)(
    'should show a notice for %s without actions',
    async (kind, text) => {
      vi.mocked(scanBook).mockResolvedValue(
        kind === 'not-in-catalog' ? { kind } : { book, kind },
      )
      render(<ScanScreen />)

      type('9780306406157')

      await screen.findByText(new RegExp(text))
      expect(
        screen.queryByRole('button', { name: /Pedir|Devolver/ }),
      ).toBeNull()
    },
  )

  it('should open the registration form filled in for an unknown book', async () => {
    vi.mocked(scanBook).mockResolvedValue({
      kind: 'register',
      prefill: {
        authors: 'Jane Doe',
        coverUrl: '',
        isbn: '9780306406157',
        title: 'Found title',
      },
    })
    render(<ScanScreen />)

    type('9780306406157')

    await waitFor(() =>
      expect(
        (screen.getByPlaceholderText('Título') as HTMLInputElement).value,
      ).toBe('Found title'),
    )
  })

  it('should resolve a code read by the camera', async () => {
    vi.mocked(scanBook).mockResolvedValue({ book, kind: 'borrow' })
    render(<ScanScreen />)

    fireEvent.click(screen.getByText('camera-reads-code'))

    await screen.findByText('A book')
    expect(scanBook).toHaveBeenCalledWith('9780306406157')
  })

  it('should reject a typed code that is not an ISBN', async () => {
    vi.mocked(scanBook).mockResolvedValue({ kind: 'invalid' })
    render(<ScanScreen />)

    type('123')

    await screen.findByText('El ISBN no es válido.')
  })

  it('should go back to scanning after the result', async () => {
    vi.mocked(scanBook).mockResolvedValue({ kind: 'not-in-catalog' })
    render(<ScanScreen />)

    type('9780306406157')
    fireEvent.click(
      await screen.findByRole('button', { name: 'Escanear otro' }),
    )

    expect(screen.getByText('camera-reads-code')).toBeTruthy()
  })

  it('should keep the first book when the camera reads another meanwhile', async () => {
    const answer = pendingScans()
    render(<ScanScreen />)

    type('9791032300039')
    fireEvent.click(screen.getByText('camera-reads-code'))
    await answer(0, { book, kind: 'borrow' })
    await answer(1, { book: otherBook, kind: 'borrow' })

    expect(screen.getByText('A book')).toBeTruthy()
    expect(screen.queryByText('Other book')).toBeNull()
  })

  it('should not show another book as borrowed', async () => {
    const answer = pendingScans()
    vi.mocked(loanAction).mockResolvedValue(
      FormResponse.success(
        { action: 'loan', bookId: 'book-id' },
        'Libro marcado como prestado.',
      ),
    )
    render(<ScanScreen />)

    type('9791032300039')
    fireEvent.click(screen.getByText('camera-reads-code'))
    await answer(0, { book, kind: 'borrow' })
    fireEvent.click(screen.getByRole('button', { name: 'Pedir prestado' }))
    await screen.findByText('Libro marcado como prestado.')
    await answer(1, { book: otherBook, kind: 'borrow' })

    expect(screen.getByText('A book')).toBeTruthy()
    expect(screen.queryByText('Other book')).toBeNull()
  })

  it('should accept the camera again after an invalid typed code', async () => {
    vi.mocked(scanBook)
      .mockResolvedValueOnce({ kind: 'invalid' })
      .mockResolvedValueOnce({ book, kind: 'borrow' })
    render(<ScanScreen />)

    type('123')
    await screen.findByText('El ISBN no es válido.')
    fireEvent.click(screen.getByText('camera-reads-code'))

    await screen.findByText('A book')
  })

  it('should reopen the camera after registering and scan the next book', async () => {
    vi.mocked(scanBook)
      .mockResolvedValueOnce({
        kind: 'register',
        prefill: {
          authors: 'Jane Doe',
          coverUrl: '',
          isbn: '9780306406157',
          title: 'Found title',
        },
      })
      .mockResolvedValueOnce({ book, kind: 'borrow' })
    vi.mocked(createBook).mockImplementation(async (previous) =>
      FormResponse.success(previous.data, 'Libro creado'),
    )
    render(<ScanScreen />)

    fireEvent.click(screen.getByText('camera-reads-code'))
    await screen.findByDisplayValue('Found title')
    expect(screen.queryByText('camera-reads-code')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }))

    fireEvent.click(await screen.findByText('camera-reads-code'))
    await screen.findByText('A book')
  })
})
