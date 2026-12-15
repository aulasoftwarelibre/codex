import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ManagementBooks } from '@/app/admin/books/components/management-books'
import {
  type ManagementBooksRequest,
  parseManagementBooksRequest,
} from '@/core/book/dto/requests/management-books.request'
import type { ManagementBooksResponse } from '@/core/book/dto/responses/management-books.response'

const navigation = vi.hoisted(() => ({ push: vi.fn() }))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: navigation.push }),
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
  ],
  counts: { all: 52, free: 40, lent: 12 },
  library: { books: 60, lent: 12 },
  page: 1,
  total: 52,
  ...patch,
})

const show = (
  response = data(),
  request: ManagementBooksRequest = parseManagementBooksRequest({}),
) => render(<ManagementBooks data={response} request={request} />)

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

    expect(screen.getByText(/60 libros, 12 prestados/)).toBeDefined()
  })

  it('has no checkboxes and leads to the edit page of each book', () => {
    show()

    expect(screen.queryAllByRole('checkbox')).toEqual([])
    const links = screen.getAllByRole('link', { name: 'Editar Clean Code' })
    for (const link of links) {
      expect(link.getAttribute('href')).toBe('/books/clean/edit')
    }
  })

  it('leads to registering a book and to scanning', () => {
    show()

    expect(
      screen.getByRole('link', { name: 'Añadir libro' }).getAttribute('href'),
    ).toBe('/books/new')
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

  it('says so when nothing matches', () => {
    show(
      data({ books: [], counts: { all: 0, free: 0, lent: 0 }, total: 0 }),
      parseManagementBooksRequest({ query: 'zzz' }),
    )

    expect(screen.getByText('Ningún libro coincide.')).toBeDefined()
  })
})
