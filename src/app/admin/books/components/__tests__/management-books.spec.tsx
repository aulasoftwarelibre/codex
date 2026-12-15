import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  ManagementBooks,
  type ManagementBooksPanel,
} from '@/app/admin/books/components/management-books'
import {
  type ManagementBooksRequest,
  parseManagementBooksRequest,
} from '@/core/book/dto/requests/management-books.request'
import type { ManagementBooksResponse } from '@/core/book/dto/responses/management-books.response'

const navigation = vi.hoisted(() => ({ push: vi.fn() }))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: navigation.push }),
}))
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

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const startsAt = new Date('2026-12-05T12:00:00Z')

const data = (
  patch: Partial<ManagementBooksResponse> = {},
): ManagementBooksResponse => ({
  books: [
    {
      authors: ['Robert C. Martin'],
      id: 'clean',
      isbn: '978-0-13-235088-4',
      reviews: 6,
      score: 4.3,
      title: 'Clean Code',
    },
    {
      authors: ['Richard M. Stallman'],
      id: 'free',
      loan: {
        id: 'l1',
        startsAt,
        user: { id: 'lucia', image: '', name: 'Lucía Romero' },
      },
      reviews: 0,
      title: 'Free Software, Free Society',
    },
    {
      authors: ['Aula de Software Libre'],
      id: 'notes',
      reviews: 0,
      title: 'Apuntes de Compiladores',
      withdrawal: { at: startsAt, reason: 'LOST' },
    },
  ],
  counts: { all: 52, free: 40, lent: 12, withdrawn: 0 },
  library: { books: 60, lent: 12, withdrawn: 4 },
  page: 1,
  total: 52,
  ...patch,
})

const show = (
  response = data(),
  request: ManagementBooksRequest = parseManagementBooksRequest({}),
  panel?: ManagementBooksPanel,
) => render(<ManagementBooks data={response} panel={panel} request={request} />)

const table = () => screen.getByRole('grid', { name: 'Libros' })

describe('ManagementBooks', () => {
  it('lists each book with its ISBN, status, borrower and score', () => {
    show()

    const clean = within(table()).getByRole('row', { name: /Clean Code/ })
    expect(clean.textContent).toContain('978-0-13-235088-4')
    expect(clean.textContent).toContain('Disponible')
    expect(clean.textContent).toContain('4,3 (6)')
    const free = within(table()).getByRole('row', { name: /Free Software/ })
    expect(free.textContent).toContain('Sin ISBN')
    expect(free.textContent).toContain('Prestado')
    expect(free.textContent).toContain('Lucía Romero')
  })

  it('summarises the whole library', () => {
    show()

    expect(
      screen.getByText('60 libros, 12 prestados y 4 dados de baja'),
    ).toBeDefined()
  })

  it('offers to withdraw each book, and to restore a withdrawn one', () => {
    show()

    const clean = within(table()).getByRole('row', { name: /Clean Code/ })
    expect(
      within(clean).getByRole('button', { name: 'Dar de baja' }),
    ).toBeDefined()
    expect(
      within(clean).queryByRole('button', { name: 'Restaurar' }),
    ).toBeNull()
    const notes = within(table()).getByRole('row', { name: /Apuntes/ })
    expect(notes.textContent).toContain('De baja')
    expect(
      within(notes).getByRole('button', { name: 'Restaurar' }),
    ).toBeDefined()
    expect(within(notes).queryByRole('link', { name: /Editar/ })).toBeNull()
    expect(
      within(notes).queryByRole('button', { name: 'Dar de baja' }),
    ).toBeNull()
  })

  it('filters the withdrawn books', async () => {
    show(data({ counts: { all: 52, free: 40, lent: 8, withdrawn: 4 } }))

    const states = screen.getByRole('radiogroup', { name: 'Estado' })
    const withdrawn = within(states).getByRole('radio', { name: /De baja/ })
    expect(withdrawn.textContent).toContain('4')
    await userEvent.click(withdrawn)

    expect(navigation.push).toHaveBeenCalledWith(
      '/admin/books?state=withdrawn',
      { scroll: false },
    )
  })

  it('has no checkboxes and opens the panel of each book in the address', () => {
    show(data(), parseManagementBooksRequest({ page: '2', state: 'free' }))

    expect(screen.queryAllByRole('checkbox')).toEqual([])
    const links = screen.getAllByRole('link', { name: 'Editar Clean Code' })
    for (const link of links) {
      expect(link.getAttribute('href')).toBe(
        '/admin/books?state=free&page=2&panel=clean',
      )
    }
  })

  it('leads to registering a book in the panel and to scanning', () => {
    show(data(), parseManagementBooksRequest({ query: 'perl' }))

    expect(
      screen.getByRole('link', { name: 'Añadir libro' }).getAttribute('href'),
    ).toBe('/admin/books?query=perl&panel=new')
    expect(
      screen.getByRole('link', { name: 'Escanear ISBN' }).getAttribute('href'),
    ).toBe('/scan')
  })

  it('shows how many books each filter leaves and puts the choice in the address', async () => {
    show()

    const states = screen.getByRole('radiogroup', { name: 'Estado' })
    expect(
      within(states).getByRole('radio', { name: /Prestados/ }).textContent,
    ).toContain('12')
    await userEvent.click(
      within(states).getByRole('radio', { name: /Prestados/ }),
    )

    expect(navigation.push).toHaveBeenCalledWith('/admin/books?state=lent', {
      scroll: false,
    })
  })

  it('puts the search in the address and goes back to the first page', async () => {
    show(data(), parseManagementBooksRequest({ page: '2', state: 'free' }))

    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Buscar libros' }),
      'perl{Enter}',
    )

    expect(navigation.push).toHaveBeenCalledWith(
      '/admin/books?query=perl&state=free',
      { scroll: false },
    )
  })

  it('moves between pages through the address', async () => {
    show(data({ total: 52 }))

    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))

    expect(navigation.push).toHaveBeenCalledWith('/admin/books?page=2', {
      scroll: false,
    })
  })

  it('opens the panel for a new book from the address', () => {
    show(data(), parseManagementBooksRequest({ panel: 'new' }), 'new')

    const panel = screen.getByRole('region', { name: 'Añadir libro' })
    expect(within(panel).getByLabelText<HTMLInputElement>('Título').value).toBe(
      '',
    )
  })

  it('opens the panel of a book filled in with its data', () => {
    show(data(), parseManagementBooksRequest({ panel: 'clean' }), {
      authors: ['Robert C. Martin'],
      id: 'clean',
      image: '/images/book.jpeg',
      isbn: '9780132350884',
      title: 'Clean Code',
    })

    const panel = screen.getByRole('region', { name: 'Editar libro' })
    expect(within(panel).getByLabelText<HTMLInputElement>('ISBN').value).toBe(
      '9780132350884',
    )
    expect(within(panel).getByLabelText<HTMLInputElement>('Título').value).toBe(
      'Clean Code',
    )
    expect(
      within(panel).getByRole('button', { name: 'Dar de baja este libro' }),
    ).toBeDefined()
  })

  it('offers no withdrawal in the panel of a new book', () => {
    show(data(), parseManagementBooksRequest({ panel: 'new' }), 'new')

    const panel = screen.getByRole('region', { name: 'Añadir libro' })
    expect(
      within(panel).queryByRole('button', { name: /Dar de baja/ }),
    ).toBeNull()
  })

  it('closes the panel back to the same list', async () => {
    show(
      data(),
      parseManagementBooksRequest({ page: '2', panel: 'new', state: 'free' }),
      'new',
    )

    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(navigation.push).toHaveBeenCalledWith(
      '/admin/books?state=free&page=2',
      { scroll: false },
    )
  })

  it('says so when nothing matches', () => {
    show(
      data({
        books: [],
        counts: { all: 0, free: 0, lent: 0, withdrawn: 0 },
        total: 0,
      }),
      parseManagementBooksRequest({ query: 'zzz' }),
    )

    expect(screen.getByText('Ningún libro coincide.')).toBeDefined()
  })
})
