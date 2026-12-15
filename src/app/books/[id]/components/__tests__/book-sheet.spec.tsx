import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { BookSheet } from '@/app/books/[id]/components/book-sheet'
import { notifySuccess } from '@/components/ui/notices'
import type { BookResponse } from '@/core/book/dto/responses/book.response'
import type { HistoricalLoansResponse } from '@/core/loan/dto/responses/historical-loans.response'
import { loanAction } from '@/core/loan/infrastructure/actions/loan-actions'
import type { ReviewResponse } from '@/core/review/dto/responses/review-response'
import type { UserResponse } from '@/core/user/dto/responses/user.response'
import { FormResponse } from '@/lib/zod/form-response'

vi.mock('server-only', () => ({}))
vi.mock('@/core/loan/infrastructure/actions/loan-actions', () => ({
  loanAction: vi.fn(),
}))
vi.mock('@/core/book/infrastructure/actions/withdraw-book', () => ({
  restoreBook: vi.fn(),
  withdrawBook: vi.fn(),
}))
vi.mock('@/components/ui/notices', () => ({
  notifyError: vi.fn(),
  notifySuccess: vi.fn(),
}))

const NOW = new Date('2026-12-14T10:00:00Z')

const book = {
  authors: ['Richard M. Stallman'],
  id: 'book-id',
  image: '/images/book.jpeg',
  isbn: '9780983159209',
  title: 'Free Software, Free Society',
} as BookResponse

const lucia = { id: 'lucia', image: '', name: 'Lucía Romero' }

const lentToLucia = {
  ...book,
  loan: { id: 'loan', startsAt: new Date('2026-11-03T10:00:00Z'), user: lucia },
} as BookResponse

const lentToSomeone = {
  ...book,
  loan: { id: 'loan', startsAt: new Date('2026-11-03T10:00:00Z') },
} as BookResponse

function person(id: string, roles: string[]) {
  return {
    email: `${id}@example.org`,
    id,
    image: '',
    name: id,
    roles,
  } as UserResponse
}

const admin = person('admin', ['ROLE_USER', 'ROLE_ADMIN'])
const member = person('member', ['ROLE_USER', 'ROLE_MEMBER'])

function review(index: number) {
  return {
    createdAt: new Date(Date.UTC(2026, 9, 30 - index)).toISOString(),
    description: `Text ${index}`,
    id: `review-${index}`,
    score: 4,
    title: `Review ${index}`,
    user: { id: `reader-${index}`, image: '', name: `Reader ${index}` },
  } as ReviewResponse
}

function pastLoan(index: number) {
  return {
    finishedAt: new Date(Date.UTC(2026, 5 - index, 30)),
    id: `past-${index}`,
    startsAt: new Date(Date.UTC(2026, 4 - index, 12)),
    user: { id: `b${index}`, image: '', name: `Borrower ${index}` },
  } as HistoricalLoansResponse
}

const stats = [5, 4, 3, 2, 1].map((score) => ({
  reviews: { 3: 2, 4: 2, 5: 8 }[score] ?? 0,
  score,
}))

const withdrawnBook = {
  ...book,
  withdrawal: {
    at: new Date('2026-11-03T10:00:00Z'),
    note: 'Se quedó en el aula',
    reason: 'LOST',
  },
} as BookResponse

function show({
  history = [],
  reviewForm,
  reviews = [],
  sheet = book,
  user,
}: {
  history?: HistoricalLoansResponse[]
  reviewForm?: ReactNode
  reviews?: ReviewResponse[]
  sheet?: BookResponse
  user?: UserResponse
}) {
  return render(
    <BookSheet
      book={sheet}
      history={history}
      now={NOW}
      reviewForm={reviewForm}
      reviews={reviews}
      stats={stats}
      user={user}
    />,
  )
}

function region(name: string) {
  return screen.getByRole('region', { name })
}

describe('BookSheet', () => {
  beforeEach(() => {
    vi.mocked(loanAction).mockResolvedValue(
      FormResponse.success(
        { action: 'loan', bookId: book.id },
        'Libro marcado como prestado.',
      ),
    )
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('should show the title, authors, score and ISBN', () => {
    show({})

    expect(
      screen.getByRole('heading', { level: 1, name: book.title }),
    ).toBeTruthy()
    expect(
      screen.getByText('Richard M. Stallman', { selector: 'p' }),
    ).toBeTruthy()
    expect(screen.getByText('ISBN 9780983159209')).toBeTruthy()
    expect(screen.getByText('de 5, con 12 reseñas')).toBeTruthy()
    expect(screen.getByText('Disponible')).toBeTruthy()
  })

  it('should show how the scores are spread', () => {
    show({})

    const spread = screen.getByRole('list', { name: 'Reparto de valoraciones' })
    expect(
      within(spread)
        .getAllByRole('listitem')
        .map((item) => within(item).getByText(/estrellas?:/).textContent),
    ).toEqual([
      '5 estrellas: 8 reseñas',
      '4 estrellas: 2 reseñas',
      '3 estrellas: 2 reseñas',
      '2 estrellas: 0 reseñas',
      '1 estrella: 0 reseñas',
    ])
  })

  it('should say who has the book and for how many days', () => {
    show({ sheet: lentToLucia, user: member })

    expect(screen.getByText('Lo tiene Lucía Romero')).toBeTruthy()
    expect(
      screen.getByText(/Desde el 3 de noviembre de 2026, hace 41 días\./),
    ).toBeTruthy()
  })

  it('should say when the book was lent today', () => {
    show({
      sheet: { ...book, loan: { id: 'loan', startsAt: NOW } } as BookResponse,
    })

    expect(
      screen.getByText(/^Desde hoy, 14 de diciembre de 2026\./),
    ).toBeTruthy()
  })

  it('should show the first reviews and the rest on demand', () => {
    show({ reviews: [0, 1, 2, 3, 4].map(review) })

    const reviews = region('Reseñas')
    expect(
      within(reviews)
        .getAllByRole('article')
        .map((article) => within(article).getByRole('heading').textContent),
    ).toEqual(['Review 0', 'Review 1', 'Review 2'])

    fireEvent.click(
      within(reviews).getByRole('button', {
        name: 'Ver las 2 reseñas restantes',
      }),
    )

    expect(within(reviews).getAllByRole('article')).toHaveLength(5)
    expect(
      within(reviews).queryByRole('button', { name: /Ver las/ }),
    ).toBeNull()
  })

  it('should head the history with the open loan, then the first past loans', () => {
    show({
      history: [0, 1, 2, 3, 4].map(pastLoan),
      sheet: lentToLucia,
      user: member,
    })

    const history = region('Histórico de préstamos')
    const names = () =>
      within(history)
        .getAllByRole('listitem')
        .map((item) => item.querySelector('b')?.textContent)
    expect(names()).toEqual([
      'Lucía Romero',
      'Borrower 0',
      'Borrower 1',
      'Borrower 2',
    ])
    expect(
      within(history).getByText('3 nov 2026 → sigue prestado'),
    ).toBeTruthy()

    fireEvent.click(
      within(history).getByRole('button', { name: 'Ver los 6 préstamos' }),
    )

    expect(names()).toHaveLength(6)
  })

  it('should show "Usuario eliminado" for a past loan whose borrower was deleted', () => {
    const { user: _deleted, ...anonymous } = pastLoan(0)
    show({ history: [anonymous], user: member })

    const history = region('Histórico de préstamos')
    expect(
      within(history)
        .getAllByRole('listitem')
        .map((item) => item.querySelector('b')?.textContent),
    ).toEqual(['Usuario eliminado'])
  })

  it('should show visitors no borrower and no history', () => {
    show({ sheet: lentToSomeone })

    expect(screen.getByText('Prestado')).toBeTruthy()
    expect(
      screen.getByText(/Desde el 3 de noviembre de 2026, hace 41 días\./),
    ).toBeTruthy()
    expect(screen.queryByText(/Lo tiene/)).toBeNull()
    expect(
      screen.queryByRole('region', { name: 'Histórico de préstamos' }),
    ).toBeNull()
  })

  it('should give admins "Editar" in the management panel', () => {
    show({ user: admin })

    expect(
      screen.getByRole('link', { name: 'Editar' }).getAttribute('href'),
    ).toBe('/admin/books?panel=book-id')
  })

  it('should give admins "Dar de baja", which asks first', () => {
    show({ user: admin })

    fireEvent.click(screen.getByRole('button', { name: 'Dar de baja' }))

    expect(
      screen.getByRole('alertdialog', {
        name: '¿Dar de baja «Free Software, Free Society»?',
      }),
    ).toBeDefined()
  })

  it('should not offer "Dar de baja" to anyone else', () => {
    show({ user: member })

    expect(screen.queryByRole('button', { name: 'Dar de baja' })).toBeNull()
  })

  it('should show an admin a withdrawn book, why and since when, to restore it', () => {
    show({
      reviewForm: <p>Formulario de reseña</p>,
      sheet: withdrawnBook,
      user: { ...admin, roles: [...admin.roles, 'ROLE_MEMBER'] },
    })

    const sheet = region('Libro')
    expect(within(sheet).getByText('De baja')).toBeDefined()
    expect(sheet.textContent).toContain(
      'Dado de baja el 3 de noviembre de 2026. Motivo: Perdido.',
    )
    expect(sheet.textContent).toContain('Se quedó en el aula')
    expect(screen.getByRole('button', { name: 'Restaurar' })).toBeDefined()
    expect(screen.queryByRole('button', { name: 'Dar de baja' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Pedir prestado' })).toBeNull()
    expect(screen.queryByText('Formulario de reseña')).toBeNull()
  })

  it('should give "Editar" to nobody else', () => {
    show({ user: member })

    expect(screen.queryByRole('link', { name: 'Editar' })).toBeNull()
  })

  it('should let a member borrow an available book', async () => {
    show({ user: member })

    fireEvent.click(screen.getByRole('button', { name: 'Pedir prestado' }))

    await waitFor(() =>
      expect(notifySuccess).toHaveBeenCalledWith(
        'Libro marcado como prestado.',
      ),
    )
    const data = vi.mocked(loanAction).mock.calls[0]?.[1] as FormData
    expect(Object.fromEntries(data)).toEqual({
      action: 'loan',
      bookId: 'book-id',
    })
  })

  it('should say the book was borrowed although the page changes at once', async () => {
    const borrower = person('lucia', ['ROLE_MEMBER'])
    const { rerender } = show({ user: borrower })
    vi.mocked(loanAction).mockImplementation(async (state) => {
      rerender(
        <BookSheet
          book={lentToLucia}
          history={[]}
          now={NOW}
          reviews={[]}
          stats={stats}
          user={borrower}
        />,
      )
      return FormResponse.success(state.data, 'Libro marcado como prestado.')
    })

    fireEvent.click(screen.getByRole('button', { name: 'Pedir prestado' }))

    await waitFor(() =>
      expect(notifySuccess).toHaveBeenCalledWith(
        'Libro marcado como prestado.',
      ),
    )
  })

  it('should let the borrower return the book', async () => {
    show({ sheet: lentToLucia, user: person('lucia', ['ROLE_MEMBER']) })

    expect(screen.getAllByText('Lo tienes tú').length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: 'Devolver' }))

    await waitFor(() => expect(loanAction).toHaveBeenCalled())
    const data = vi.mocked(loanAction).mock.calls[0]?.[1] as FormData
    expect(data.get('action')).toBe('return')
  })

  it('should let an admin return on the borrower behalf, with its own action', async () => {
    show({ sheet: lentToLucia, user: admin })

    expect(screen.queryByRole('button', { name: 'Devolver' })).toBeNull()
    fireEvent.click(
      screen.getByRole('button', { name: 'Devolver en su nombre' }),
    )

    await waitFor(() => expect(loanAction).toHaveBeenCalled())
    const data = vi.mocked(loanAction).mock.calls[0]?.[1] as FormData
    expect(data.get('action')).toBe('return')
  })

  it('should offer no loan action to whoever cannot use it', () => {
    const { unmount } = show({ user: person('user', ['ROLE_USER']) })
    expect(screen.queryByRole('button', { name: /Pedir|Devolver/ })).toBeNull()
    unmount()

    show({ sheet: lentToLucia, user: member })
    expect(screen.queryByRole('button', { name: /Pedir|Devolver/ })).toBeNull()
  })

  describe('deleting reviews', () => {
    const reviews = [0, 1].map(review)

    it('should offer an admin to delete any review', () => {
      show({ reviews, user: admin })

      expect(screen.getAllByRole('button', { name: 'Eliminar' })).toHaveLength(
        2,
      )
    })

    it('should leave a user their own review to the form, and nobody else', () => {
      show({
        reviews,
        user: person('reader-1', ['ROLE_USER', 'ROLE_MEMBER']),
      })

      expect(screen.queryByRole('button', { name: /^Eliminar/ })).toBeNull()
    })

    it('should not offer an admin to delete their own review from the list', () => {
      show({ reviews, user: person('reader-1', ['ROLE_USER', 'ROLE_ADMIN']) })

      expect(screen.getAllByRole('button', { name: 'Eliminar' })).toHaveLength(
        1,
      )
    })

    it('should not offer visitors to delete any', () => {
      show({ reviews })

      expect(screen.queryByRole('button', { name: /^Eliminar/ })).toBeNull()
    })
  })
})
