import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { Catalog } from '@/app/books/components/catalog'
import { Notices } from '@/components/ui/notices'
import { parseCatalogRequest } from '@/core/book/dto/requests/catalog.request'
import type {
  CatalogBook,
  CatalogResponse,
} from '@/core/book/dto/responses/catalog.response'
import { loanAction } from '@/core/loan/infrastructure/actions/loan-actions'
import type { UserResponse } from '@/core/user/dto/responses/user.response'

const navigation = vi.hoisted(() => ({ push: vi.fn() }))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: navigation.push }),
}))
vi.mock('@/core/loan/infrastructure/actions/loan-actions', () => ({
  loanAction: vi.fn(),
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const startsAt = new Date('2026-12-05T12:00:00Z')

const free: CatalogBook = {
  authors: ['Eric S. Raymond'],
  id: 'free',
  reviews: 4,
  score: 4.3,
  title: 'The Cathedral',
}
const mine: CatalogBook = {
  authors: ['Brian Kernighan'],
  id: 'mine',
  loan: {
    id: 'l1',
    startsAt,
    user: { id: 'marta', image: '', name: 'Marta Cabello' },
  },
  reviews: 0,
  title: 'The C Language',
}
const theirs: CatalogBook = {
  authors: ['Linus Torvalds'],
  id: 'theirs',
  loan: {
    id: 'l2',
    startsAt,
    user: { id: 'luis', image: '', name: 'Luis Romero' },
  },
  reviews: 9,
  score: 3.8,
  title: 'Just for Fun',
}
const hidden: CatalogBook = {
  ...theirs,
  id: 'hidden',
  loan: { id: 'l3', startsAt },
  title: 'Hidden one',
}

const response = (
  books: CatalogBook[],
  patch: Partial<CatalogResponse> = {},
): CatalogResponse => ({
  available: 1,
  books,
  counts: {
    score: { '4': 1, '4.5': 0, any: books.length },
    state: { all: books.length, free: 1, lent: 2, mine: 1 },
  },
  mine: [],
  total: books.length,
  ...patch,
})

const person = (...roles: string[]): UserResponse => ({
  email: 'marta@example.org',
  id: 'marta',
  image: '',
  name: 'Marta Cabello',
  roles,
})

const show = (catalog: CatalogResponse, user?: UserResponse) =>
  render(
    <>
      <Notices />
      <Catalog
        catalog={catalog}
        request={parseCatalogRequest({})}
        user={user}
      />
    </>,
  )

const tile = (title: string) => screen.getByRole('article', { name: title })

describe('Catalog', () => {
  it('shows the score to one decimal, the reviews and a dash without them', () => {
    show(response([free, mine]))

    expect(tile('The Cathedral').textContent).toContain('4,3')
    expect(tile('The Cathedral').textContent).toContain('(4)')
    expect(tile('The C Language').textContent).toContain('—')
  })

  it('counts the books and the available ones, in singular when there is one', () => {
    const { unmount } = show(response([free]))
    expect(screen.getByText('1 libro, 1 disponible')).toBeDefined()
    unmount()

    show(response([free, mine], { available: 0 }))
    expect(screen.getByText('2 libros, 0 disponibles')).toBeDefined()
  })

  it('offers to borrow only to members, and to return only to the borrower', () => {
    const { unmount } = show(
      response([free, mine, theirs]),
      person('ROLE_USER', 'ROLE_MEMBER'),
    )

    expect(
      within(tile('The Cathedral')).getByRole('button', {
        name: 'Pedir prestado',
      }),
    ).toBeDefined()
    expect(
      within(tile('The C Language')).getByRole('button', { name: 'Devolver' }),
    ).toBeDefined()
    expect(within(tile('Just for Fun')).queryByRole('button')).toBeNull()
    unmount()

    show(response([free, mine, theirs]), person('ROLE_USER'))
    expect(screen.queryAllByRole('button', { name: 'Pedir prestado' })).toEqual(
      [],
    )
  })

  it('says who has a book and since when to users, and only since when to visitors', () => {
    const { unmount } = show(
      response([theirs]),
      person('ROLE_USER', 'ROLE_MEMBER'),
    )
    expect(tile('Just for Fun').textContent).toContain(
      'Lo tiene Luis desde el 5 dic',
    )
    unmount()

    show(response([hidden]))
    const text = tile('Hidden one').textContent
    expect(text).toContain('Prestado')
    expect(text).toContain('desde el 5 dic')
    expect(text).not.toContain('Luis')
  })

  it('shows the loans of the user and the filter only to those who can use them', () => {
    const { unmount } = show(
      response([free], { mine: [mine] }),
      person('ROLE_USER', 'ROLE_MEMBER'),
    )
    expect(screen.getByRole('region', { name: 'Tus préstamos' })).toBeDefined()
    expect(screen.getByRole('radio', { name: /Los tengo yo/ })).toBeDefined()
    unmount()

    show(response([free]))
    expect(screen.queryByRole('region', { name: 'Tus préstamos' })).toBeNull()
    expect(screen.queryByText('Los tengo yo')).toBeNull()
  })

  it('offers admins to add a book in the management panel', () => {
    show(response([free]), person('ROLE_USER', 'ROLE_ADMIN'))

    expect(
      screen.getByRole('link', { name: 'Añadir libro' }).getAttribute('href'),
    ).toBe('/admin/books?panel=new')
  })

  it('shows what each filter would leave', () => {
    show(response([free, mine, theirs]), person('ROLE_MEMBER'))

    expect(
      screen.getByRole('radio', { name: /Prestados/ }).textContent,
    ).toContain('2')
  })

  it('borrows and tells the person', async () => {
    vi.mocked(loanAction).mockResolvedValue({
      data: { action: 'loan', bookId: 'free' },
      message: 'Libro marcado como prestado.',
      success: true,
    })
    show(response([free]), person('ROLE_MEMBER'))

    await userEvent.click(
      screen.getByRole('button', { name: 'Pedir prestado' }),
    )

    expect(
      await screen.findByText('Libro marcado como prestado.'),
    ).toBeDefined()
    expect(vi.mocked(loanAction).mock.calls[0]?.[1].get('bookId')).toBe('free')
    expect(vi.mocked(loanAction).mock.calls[0]?.[1].get('action')).toBe('loan')
  })

  it('tells the person when it could not be done', async () => {
    vi.mocked(loanAction).mockResolvedValue({
      data: { action: 'loan', bookId: 'free' },
      errors: [
        {
          code: 'custom',
          message: 'El libro ya no está disponible.',
          path: [],
        },
      ],
      success: false,
    })
    show(response([free]), person('ROLE_MEMBER'))

    await userEvent.click(
      screen.getByRole('button', { name: 'Pedir prestado' }),
    )

    expect(
      await screen.findByText('El libro ya no está disponible.'),
    ).toBeDefined()
  })

  it('puts the filters in the address', async () => {
    show(response([free]))

    await userEvent.click(screen.getByRole('radio', { name: /Prestados/ }))

    await waitFor(() =>
      expect(navigation.push).toHaveBeenCalledWith('/books?state=lent', {
        scroll: false,
      }),
    )
  })

  it('says that there are no books yet when nothing filters them', () => {
    show(response([], { total: 0 }))

    expect(
      screen.getByText('Todavía no hay libros en el catálogo.'),
    ).toBeDefined()
    expect(screen.queryByRole('button', { name: 'Quitar filtros' })).toBeNull()
  })

  it('offers to remove the filters when nothing matches', async () => {
    render(
      <Catalog
        catalog={response([], { total: 0 })}
        request={parseCatalogRequest({ query: 'zzz', sort: 'score' })}
      />,
    )

    await userEvent.click(
      screen.getByRole('button', { name: 'Quitar filtros' }),
    )

    expect(navigation.push).toHaveBeenCalledWith('/books?sort=score', {
      scroll: false,
    })
  })

  it('loads 12 more books', async () => {
    render(
      <Catalog
        catalog={response([free], { total: 30 })}
        request={parseCatalogRequest({ shown: '12' })}
      />,
    )

    await userEvent.click(
      screen.getByRole('button', { name: 'Mostrar más libros' }),
    )

    expect(navigation.push).toHaveBeenCalledWith('/books?shown=24', {
      scroll: false,
    })
  })
})
