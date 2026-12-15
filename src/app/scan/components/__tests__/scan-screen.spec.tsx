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
import { restoreBook } from '@/core/book/infrastructure/actions/withdraw-book'
import { loanAction } from '@/core/loan/infrastructure/actions/loan-actions'
import { FormResponse } from '@/lib/zod/form-response'

vi.mock('server-only', () => ({}))
vi.mock('@/core/book/infrastructure/actions/scan-book', () => ({
  scanBook: vi.fn(),
}))
vi.mock('@/core/loan/infrastructure/actions/loan-actions', () => ({
  loanAction: vi.fn(),
}))
vi.mock('@/core/book/infrastructure/actions/withdraw-book', () => ({
  restoreBook: vi.fn(),
  withdrawBook: vi.fn(),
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
const navigation = vi.hoisted(() => ({ push: vi.fn() }))
vi.mock('next/navigation', () => ({
  redirect: vi.fn(),
  useRouter: () => ({ push: navigation.push }),
}))
vi.mock('@/app/scan/components/barcode-scanner', () => ({
  BarcodeScanner: ({
    onCode,
    paused,
    searching,
  }: {
    onCode: (isbn: string) => void
    paused?: boolean
    searching?: string
  }) => (
    <>
      {!paused && (
        <button onClick={() => onCode('9780306406157')} type="button">
          camera-reads-code
        </button>
      )}
      {searching && <p>searching-{searching}</p>}
    </>
  ),
}))

const book = {
  authors: ['Jane Doe'],
  id: 'book-id',
  image: '/api/books/book-id/cover?v=1',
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

const score = { average: 4.3, reviews: 6 }

async function read() {
  await act(async () => {
    fireEvent.click(screen.getByText('camera-reads-code'))
  })
}

async function type(isbn: string) {
  fireEvent.change(screen.getByLabelText('¿No lo lee? Escribe el ISBN'), {
    target: { value: isbn },
  })
  // Lets the look-up end before the next step, as a person would
  await act(async () => {
    fireEvent.submit(screen.getByRole('form', { name: 'Buscar por ISBN' }))
  })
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

  describe('a withdrawn book', () => {
    const withdrawn = {
      ...book,
      withdrawal: {
        at: new Date('2026-11-03T10:00:00Z'),
        note: 'Se quedó en el aula',
        reason: 'LOST',
      },
    } as BookResponse

    it('should show its reason and offer to restore it', async () => {
      vi.mocked(scanBook).mockResolvedValue({
        book: withdrawn,
        kind: 'withdrawn',
        score,
      })
      vi.mocked(restoreBook).mockResolvedValue(
        FormResponse.success(
          { bookId: 'book-id' },
          'El libro se ha restaurado.',
        ),
      )
      render(<ScanScreen />)

      await type('9780306406157')

      await screen.findByText('De baja')
      expect(screen.getByText(/Perdido/)).toBeTruthy()
      expect(screen.getByText(/Se quedó en el aula/)).toBeTruthy()

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Restaurar' }))
      })

      expect(vi.mocked(restoreBook).mock.calls[0]?.[1].get('bookId')).toBe(
        'book-id',
      )
    })
  })

  describe('to register a loan', () => {
    it.each(['borrow', 'only-members'] as const)(
      'should return to the loan panel with the book chosen (%s)',
      async (kind) => {
        vi.mocked(scanBook).mockResolvedValue({ book, kind, score })
        render(<ScanScreen forLoan />)

        await type('9780306406157')

        await waitFor(() =>
          expect(navigation.push).toHaveBeenCalledWith(
            '/admin/loans?panel=new&book=book-id',
          ),
        )
        expect(loanAction).not.toHaveBeenCalled()
      },
    )

    it('should show a book already on loan as usual', async () => {
      vi.mocked(scanBook).mockResolvedValue({
        book: loanedBook,
        kind: 'return-on-behalf',
        score,
      })
      render(<ScanScreen forLoan />)

      await type('9780306406157')

      await screen.findByText('A book')
      expect(navigation.push).not.toHaveBeenCalled()
    })

    it('should not leave the scanner when not registering a loan', async () => {
      vi.mocked(scanBook).mockResolvedValue({ book, kind: 'borrow', score })
      render(<ScanScreen />)

      await type('9780306406157')

      await screen.findByText('A book')
      expect(navigation.push).not.toHaveBeenCalled()
    })
  })

  it('should show the book and change nothing until confirmed', async () => {
    vi.mocked(scanBook).mockResolvedValue({ book, kind: 'borrow', score })
    render(<ScanScreen />)

    await type('9780306406157')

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

    await read()
    await read()

    await screen.findByText('searching-9780306406157')
    expect(vibrate).toHaveBeenCalledOnce()

    await answer(0, { kind: 'invalid' })
    expect(screen.queryByText('searching-9780306406157')).toBeNull()
    Reflect.deleteProperty(navigator, 'vibrate')
  })

  it('should borrow once confirmed and show the result', async () => {
    vi.mocked(scanBook).mockResolvedValue({ book, kind: 'borrow', score })
    vi.mocked(loanAction).mockResolvedValue(
      FormResponse.success(
        { action: 'loan', bookId: 'book-id' },
        'Libro marcado como prestado.',
      ),
    )
    render(<ScanScreen />)

    await type('9780306406157')
    fireEvent.click(
      await screen.findByRole('button', { name: 'Pedir prestado' }),
    )

    await screen.findByText('Libro marcado como prestado.')
    const data = vi.mocked(loanAction).mock.calls[0]?.[1]
    expect(data?.get('action')).toBe('loan')
    expect(data?.get('bookId')).toBe('book-id')
  })

  it('should return your own book', async () => {
    vi.mocked(scanBook).mockResolvedValue({
      book: loanedBook,
      kind: 'return',
      score,
    })
    vi.mocked(loanAction).mockResolvedValue(
      FormResponse.success(
        { action: 'return', bookId: 'book-id' },
        'Libro marcado como devuelto.',
      ),
    )
    render(<ScanScreen />)

    await type('9780306406157')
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
      score,
    })
    render(<ScanScreen />)

    await type('9780306406157')

    expect((await screen.findAllByText(/Ana Borrower/)).length).toBeGreaterThan(
      0,
    )
    expect(
      screen.getByRole('button', {
        name: 'Devolver en su nombre',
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
        kind === 'not-in-catalog' ? { kind } : { book, kind, score },
      )
      render(<ScanScreen />)

      await type('9780306406157')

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

    await type('9780306406157')

    await waitFor(() =>
      expect((screen.getByLabelText('Título') as HTMLInputElement).value).toBe(
        'Found title',
      ),
    )
  })

  it('should show the cover found for an unknown book', async () => {
    vi.mocked(scanBook).mockResolvedValue({
      kind: 'register',
      prefill: {
        authors: 'Jane Doe',
        coverUrl: 'https://covers.openlibrary.org/b/id/1-L.jpg',
        isbn: '9780306406157',
        title: 'Found title',
      },
    })
    render(<ScanScreen />)

    await type('9780306406157')

    const cover = await screen.findByRole('img', { name: 'Found title' })
    expect(cover.querySelector('img')?.getAttribute('src')).toBe(
      'https://covers.openlibrary.org/b/id/1-L.jpg',
    )
  })

  it('should resolve a code read by the camera', async () => {
    vi.mocked(scanBook).mockResolvedValue({ book, kind: 'borrow', score })
    render(<ScanScreen />)

    await read()

    await screen.findByText('A book')
    expect(scanBook).toHaveBeenCalledWith('9780306406157')
  })

  it('should reject a typed code that is not an ISBN', async () => {
    vi.mocked(scanBook).mockResolvedValue({ kind: 'invalid' })
    render(<ScanScreen />)

    await type('123')

    await screen.findByText(
      'El ISBN no es válido. Revisa que tenga 10 o 13 cifras.',
    )
  })

  it('should go back to scanning after the result', async () => {
    vi.mocked(scanBook).mockResolvedValue({ kind: 'not-in-catalog' })
    render(<ScanScreen />)

    await type('9780306406157')
    fireEvent.click(
      await screen.findByRole('button', { name: 'Escanear otro' }),
    )

    expect(screen.getByText('camera-reads-code')).toBeTruthy()
  })

  it('should keep the first book when the camera reads another meanwhile', async () => {
    const answer = pendingScans()
    render(<ScanScreen />)

    await type('9791032300039')
    await read()
    await answer(0, { book, kind: 'borrow', score })
    await answer(1, { book: otherBook, kind: 'borrow', score })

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

    await type('9791032300039')
    await read()
    await answer(0, { book, kind: 'borrow', score })
    fireEvent.click(screen.getByRole('button', { name: 'Pedir prestado' }))
    await screen.findByText('Libro marcado como prestado.')
    await answer(1, { book: otherBook, kind: 'borrow', score })

    expect(screen.getByText('A book')).toBeTruthy()
    expect(screen.queryByText('Other book')).toBeNull()
  })

  it('should accept the camera again after an invalid typed code', async () => {
    vi.mocked(scanBook)
      .mockResolvedValueOnce({ kind: 'invalid' })
      .mockResolvedValueOnce({ book, kind: 'borrow', score })
    render(<ScanScreen />)

    await type('123')
    await screen.findByText(/El ISBN no es válido/)
    await read()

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
      .mockResolvedValueOnce({ book, kind: 'borrow', score })
    vi.mocked(createBook).mockImplementation(async (previous) =>
      FormResponse.success(previous.data, 'Libro creado'),
    )
    render(<ScanScreen />)

    await read()
    await screen.findByDisplayValue('Found title')
    expect(screen.queryByText('camera-reads-code')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Añadir al catálogo' }))

    await screen.findByText('camera-reads-code')
    await read()
    await screen.findByText('A book')
  })
  it('should wait for a code and say what it offers', () => {
    render(<ScanScreen />)

    expect(screen.getByText('Esperando un código…')).toBeTruthy()
  })

  it('should show the cover, author and score before confirming', async () => {
    vi.mocked(scanBook).mockResolvedValue({ book, kind: 'borrow', score })
    render(<ScanScreen />)

    await type('9780306406157')

    expect(await screen.findByText('Jane Doe')).toBeTruthy()
    expect(screen.getByRole('img', { name: 'A book' })).toBeTruthy()
    expect(
      screen.getByRole('img', { name: '4,3 de 5, 6 reseñas' }),
    ).toBeTruthy()
    expect(screen.getByText('Disponible')).toBeTruthy()
    expect(
      screen.getByRole('link', { name: 'Ver ficha' }).getAttribute('href'),
    ).toBe('/books/book-id')
  })

  it('should show the book as on loan once borrowed', async () => {
    vi.mocked(scanBook).mockResolvedValue({ book, kind: 'borrow', score })
    vi.mocked(loanAction).mockResolvedValue(
      FormResponse.success(
        { action: 'loan', bookId: 'book-id' },
        'Libro marcado como prestado.',
      ),
    )
    render(<ScanScreen />)

    await type('9780306406157')
    fireEvent.click(
      await screen.findByRole('button', { name: 'Pedir prestado' }),
    )

    await screen.findByText('Libro marcado como prestado.')
    expect(screen.getByText('Prestado')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Pedir prestado' })).toBeNull()
  })

  it('should tell who has a book already on loan', async () => {
    vi.mocked(scanBook).mockResolvedValue({
      book: loanedBook,
      kind: 'already-loaned',
      score,
    })
    render(<ScanScreen />)

    await type('9780306406157')

    expect(
      await screen.findByText('Este libro ya lo tiene Ana Borrower.'),
    ).toBeTruthy()
  })

  it('should tell a non-member whom to ask', async () => {
    vi.mocked(scanBook).mockResolvedValue({ book, kind: 'only-members', score })
    render(<ScanScreen />)

    await type('9780306406157')

    expect(await screen.findByText(/Pide a un administrador/)).toBeTruthy()
  })

  it('should ask a visitor to sign in', async () => {
    vi.mocked(scanBook).mockResolvedValue({ kind: 'unauthenticated' })
    render(<ScanScreen />)

    await type('9780306406157')

    expect(
      (
        await screen.findByRole('link', { name: 'Iniciar sesión' })
      ).getAttribute('href'),
    ).toBe('/signin')
  })

  it('should discard a new book and scan again', async () => {
    vi.mocked(scanBook).mockResolvedValue({
      kind: 'register',
      prefill: { authors: '', coverUrl: '', isbn: '9780306406157', title: '' },
    })
    render(<ScanScreen />)

    await type('9780306406157')
    fireEvent.click(
      await screen.findByRole('button', { name: 'Descartar y escanear otro' }),
    )

    expect(screen.getByText('camera-reads-code')).toBeTruthy()
    expect(createBook).not.toHaveBeenCalled()
  })

  it('should look up a typed ISBN while a result is shown', async () => {
    vi.mocked(scanBook)
      .mockResolvedValueOnce({ book, kind: 'borrow', score })
      .mockResolvedValueOnce({ book: otherBook, kind: 'borrow', score })
    render(<ScanScreen />)

    await type('9780306406157')
    await screen.findByText('A book')
    await type('9791032300039')

    await screen.findByText('Other book')
    expect(screen.queryByText('A book')).toBeNull()
  })
})
