import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { MyLoans } from '@/app/settings/components/my-loans'
import type {
  MyLoanHistoryResponse,
  MyLoanResponse,
} from '@/core/loan/dto/responses/my-loans.response'
import { loanAction } from '@/core/loan/infrastructure/actions/loan-actions'

vi.mock('@/core/loan/infrastructure/actions/loan-actions', () => ({
  loanAction: vi.fn(),
}))
vi.mock('@/components/ui/notices', () => ({
  notifyError: vi.fn(),
  notifySuccess: vi.fn(),
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const open: MyLoanResponse[] = [
  {
    authors: ['David Thomas', 'Andrew Hunt'],
    bookId: 'pragmatic',
    startsAt: new Date('2026-11-27T12:00:00Z'),
    title: 'The Pragmatic Programmer',
  },
  {
    authors: ['Scott Chacon', 'Ben Straub'],
    bookId: 'git',
    startsAt: new Date('2026-12-05T12:00:00Z'),
    title: 'Pro Git',
  },
]

const past = (n: number): MyLoanHistoryResponse => ({
  authors: ['Jane Doe'],
  bookId: `old-${n}`,
  finishedAt: new Date('2026-02-10T12:00:00Z'),
  id: `l-${n}`,
  startsAt: new Date('2026-02-01T12:00:00Z'),
  title: `Old book ${n}`,
})

const section = () => screen.getByRole('region', { name: 'Mis préstamos' })

describe('MyLoans', () => {
  it('lists the open loans with the date and how many there are', () => {
    render(<MyLoans history={[]} loans={open} />)

    const [first, second, ...rest] = within(section()).getAllByRole('listitem')
    expect(rest).toHaveLength(0)
    expect(first?.textContent).toContain('The Pragmatic Programmer')
    expect(first?.textContent).toContain(
      'David Thomas, Andrew Hunt · desde el 27 de noviembre',
    )
    expect(second?.textContent).toContain('desde el 5 de diciembre')
    expect(within(section()).getByText('2 abiertos')).toBeTruthy()
    expect(
      within(first as HTMLElement)
        .getByRole('link')
        .getAttribute('href'),
    ).toBe('/books/pragmatic')
  })

  it('has an anchor for the menu and the bottom bar', () => {
    render(<MyLoans history={[]} loans={open} />)

    expect(section().id).toBe('mis-prestamos')
  })

  it('returns a book from its row', async () => {
    vi.mocked(loanAction).mockResolvedValue({
      data: { action: 'return', bookId: 'git' },
      errors: [],
      message: 'Libro marcado como devuelto.',
      success: true,
    } as never)
    render(<MyLoans history={[]} loans={open} />)

    await userEvent.click(
      within(
        screen.getByText('Pro Git').closest('li') as HTMLElement,
      ).getByRole('button', { name: 'Devolver' }),
    )

    const data = vi.mocked(loanAction).mock.calls[0]?.[1]
    expect(data?.get('bookId')).toBe('git')
    expect(data?.get('action')).toBe('return')
  })

  it('says so when there are no open loans', () => {
    render(<MyLoans history={[]} loans={[]} />)

    expect(screen.getByText('No tienes ningún libro prestado.')).toBeTruthy()
    expect(screen.getByText('0 abiertos')).toBeTruthy()
  })

  it('counts the returned books and opens them', async () => {
    render(<MyLoans history={[past(1), past(2)]} loans={[]} />)

    expect(screen.getByText(/Has devuelto 2 libros\./)).toBeTruthy()
    expect(screen.queryByText('Old book 1')).toBeNull()

    await userEvent.click(screen.getByRole('button', { name: 'Ver histórico' }))

    expect(screen.getByText('Old book 1')).toBeTruthy()
    expect(screen.getByText('Old book 2')).toBeTruthy()
    expect(
      screen.getAllByText(/del 1 de febrero de 2026 al 10 de febrero de 2026/),
    ).toHaveLength(2)

    await userEvent.click(
      screen.getByRole('button', { name: 'Ocultar histórico' }),
    )

    expect(screen.queryByText('Old book 1')).toBeNull()
  })

  it('uses the singular for one book', () => {
    render(<MyLoans history={[past(1)]} loans={[]} />)

    expect(screen.getByText(/Has devuelto 1 libro\./)).toBeTruthy()
  })

  it('offers no history to someone who has returned nothing', () => {
    render(<MyLoans history={[]} loans={open} />)

    expect(screen.getByText('Aún no has devuelto ningún libro.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Ver histórico' })).toBeNull()
  })
})
