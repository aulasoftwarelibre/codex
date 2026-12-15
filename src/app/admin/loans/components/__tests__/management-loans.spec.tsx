import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ManagementLoans } from '@/app/admin/loans/components/management-loans'
import {
  type ManagementLoansRequest,
  parseManagementLoansRequest,
} from '@/core/loan/dto/requests/management-loans.request'
import type { ManagementLoansResponse } from '@/core/loan/dto/responses/management-loans.response'
import {
  findLendableBooks,
  lendBook,
} from '@/core/loan/infrastructure/actions/lend-book'
import { loanAction } from '@/core/loan/infrastructure/actions/loan-actions'

const navigation = vi.hoisted(() => ({ push: vi.fn() }))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: navigation.push }),
}))
vi.mock('@/core/loan/infrastructure/actions/loan-actions', () => ({
  loanAction: vi.fn(),
}))
vi.mock('@/core/loan/infrastructure/actions/lend-book', () => ({
  findLendableBooks: vi.fn(),
  lendBook: vi.fn(),
}))
vi.mock('@/components/ui/notices', () => ({
  notifyError: vi.fn(),
  notifySuccess: vi.fn(),
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const lucia = {
  email: 'lucia@example.org',
  id: 'lucia',
  image: '',
  name: 'Lucía Romero',
}

const [long, short] = [
  {
    book: {
      authors: ['Frederick P. Brooks Jr.'],
      id: 'mmm',
      title: 'The Mythical Man-Month',
    },
    days: 195,
    id: 'l1',
    long: true,
    startsAt: new Date('2026-06-02T12:00:00Z'),
    user: lucia,
  },
  {
    book: { authors: ['Martin Fowler'], id: 'ref', title: 'Refactoring' },
    days: 5,
    id: 'l2',
    long: false,
    startsAt: new Date('2026-12-09T12:00:00Z'),
    user: { ...lucia, id: 'inigo', name: 'Íñigo Serrano' },
  },
] as const

const data = (
  patch: Partial<ManagementLoansResponse> = {},
): ManagementLoansResponse => ({
  counts: { open: 31, past: 412 },
  loans: [
    {
      book: {
        authors: ['Frederick P. Brooks Jr.'],
        id: 'mmm',
        title: 'The Mythical Man-Month',
      },
      days: 195,
      id: 'l1',
      long: true,
      startsAt: new Date('2026-06-02T12:00:00Z'),
      user: lucia,
    },
    {
      book: { authors: ['Martin Fowler'], id: 'ref', title: 'Refactoring' },
      days: 5,
      id: 'l2',
      long: false,
      startsAt: new Date('2026-12-09T12:00:00Z'),
      user: { ...lucia, id: 'inigo', name: 'Íñigo Serrano' },
    },
  ],
  page: 1,
  total: 31,
  ...patch,
})

const show = (
  response = data(),
  request: ManagementLoansRequest = parseManagementLoansRequest({}),
) => render(<ManagementLoans data={response} request={request} />)

const table = () => screen.getByRole('grid', { name: 'Préstamos' })

describe('ManagementLoans', () => {
  it('lists each open loan with book, borrower, start date and days', () => {
    show()

    const first = within(table()).getByRole('row', {
      name: /The Mythical Man-Month/,
    })
    expect(first.textContent).toContain('Lucía Romero')
    expect(first.textContent).toContain('2 jun 2026')
    expect(first.textContent).toContain('195 días')
    expect(
      within(table()).getByRole('row', { name: /Refactoring/ }).textContent,
    ).toContain('5 días')
  })

  it('says 1 día for one day', () => {
    show(data({ loans: [{ ...short, days: 1 }] }))

    expect(table().textContent).toContain('1 día')
    expect(table().textContent).not.toContain('1 días')
  })

  it('makes the long loans stand out and only those', () => {
    show()

    const long = within(table()).getByText('195 días')
    const short = within(table()).getByText('5 días')
    expect(long.className).toContain('st')
    expect(short.className).not.toContain('st')
  })

  it('summarises the whole library and counts both tabs', () => {
    show()

    expect(
      screen.getByText(/31 préstamos abiertos y 412 en el histórico/),
    ).toBeDefined()
    const tabs = screen.getByRole('radiogroup', { name: 'Vista' })
    expect(
      within(tabs).getByRole('radio', { name: /Abiertos/ }).textContent,
    ).toContain('31')
    expect(
      within(tabs).getByRole('radio', { name: /Histórico/ }).textContent,
    ).toContain('412')
  })

  it('puts the tab in the address', async () => {
    show()

    await userEvent.click(screen.getByRole('radio', { name: /Histórico/ }))

    expect(navigation.push).toHaveBeenCalledWith('/admin/loans?tab=past', {
      scroll: false,
    })
  })

  it('shows past loans with both dates and no return button', () => {
    show(
      data({
        loans: [
          {
            book: { authors: ['Jane Doe'], id: 'old', title: 'Old book' },
            days: 10,
            finishedAt: new Date('2026-03-10T12:00:00Z'),
            id: 'p1',
            long: false,
            startsAt: new Date('2026-03-01T12:00:00Z'),
            user: lucia,
          },
        ],
      }),
      parseManagementLoansRequest({ tab: 'past' }),
    )

    const row = within(table()).getByRole('row', { name: /Old book/ })
    expect(row.textContent).toContain('1 mar 2026')
    expect(row.textContent).toContain('10 mar 2026')
    expect(screen.queryAllByRole('button', { name: 'Devolver' })).toEqual([])
  })

  it('names a deleted borrower', () => {
    show(
      data({ loans: [{ ...long, user: undefined }] }),
      parseManagementLoansRequest({ tab: 'past' }),
    )

    expect(table().textContent).toContain('Usuario eliminado')
  })

  it('returns a book without asking for anything else', async () => {
    vi.mocked(loanAction).mockResolvedValue({
      data: { action: 'return', bookId: 'mmm' },
      errors: [],
      message: 'Libro marcado como devuelto.',
      success: true,
    } as never)
    show()

    await userEvent.click(
      within(
        within(table()).getByRole('row', { name: /The Mythical Man-Month/ }),
      ).getByRole('button', { name: 'Devolver' }),
    )

    const form = vi.mocked(loanAction).mock.calls[0]?.[1] as FormData
    expect(form.get('bookId')).toBe('mmm')
    expect(form.get('action')).toBe('return')
  })

  it('puts the search in the address and goes back to the first page', async () => {
    show(data(), parseManagementLoansRequest({ page: '2', tab: 'past' }))

    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Buscar préstamos' }),
      'perl{Enter}',
    )

    expect(navigation.push).toHaveBeenCalledWith(
      '/admin/loans?query=perl&tab=past',
      { scroll: false },
    )
  })

  it('moves between pages through the address', async () => {
    show(data({ total: 52 }))

    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))

    expect(navigation.push).toHaveBeenCalledWith('/admin/loans?page=2', {
      scroll: false,
    })
  })

  it('says so when there are no loans', () => {
    show(data({ loans: [], total: 0 }))

    expect(screen.getByText('Ningún préstamo abierto.')).toBeDefined()
  })

  describe('registering a loan', () => {
    const members = [
      { email: 'inigo@example.org', id: 'inigo', name: 'Íñigo Serrano' },
      { email: 'lucia@example.org', id: 'lucia', name: 'Lucía Romero' },
    ]
    const ddd = {
      authors: ['Eric Evans'],
      id: 'ddd',
      title: 'Domain-Driven Design',
    }

    it('opens the panel from the address', () => {
      show()

      expect(
        screen
          .getByRole('link', { name: /Registrar préstamo/ })
          .getAttribute('href'),
      ).toBe('/admin/loans?panel=new')
      expect(screen.queryByRole('form', { name: 'Registrar préstamo' })).toBe(
        null,
      )
    })

    it('shows the book chosen by scanning and leads to the scanner', () => {
      render(
        <ManagementLoans
          data={data()}
          panel={{ book: ddd, members }}
          request={parseManagementLoansRequest({ book: 'ddd', panel: 'new' })}
        />,
      )

      const form = screen.getByRole('form', { name: 'Registrar préstamo' })
      expect(
        (within(form).getByRole('combobox') as HTMLInputElement).value,
      ).toBe('Domain-Driven Design')
      expect(
        within(form)
          .getByRole('link', { name: 'Escanear código de barras' })
          .getAttribute('href'),
      ).toBe('/scan?lend=1')
    })

    it('registers the loan for the book and member chosen and closes', async () => {
      vi.mocked(lendBook).mockResolvedValue({
        data: { bookId: 'ddd', userId: 'inigo' },
        message: 'Préstamo registrado.',
        success: true,
      })
      vi.mocked(findLendableBooks).mockResolvedValue([ddd])
      render(
        <ManagementLoans
          data={data()}
          panel={{ members }}
          request={parseManagementLoansRequest({ panel: 'new' })}
        />,
      )
      const form = screen.getByRole('form', { name: 'Registrar préstamo' })

      await userEvent.type(within(form).getByRole('combobox'), 'domain')
      await userEvent.click(
        await screen.findByRole('option', { name: /Domain/ }),
      )
      await userEvent.click(within(form).getByRole('button', { name: /Socio/ }))
      await userEvent.click(
        await screen.findByRole('option', { name: /Íñigo/ }),
      )
      await userEvent.click(
        within(form).getByRole('button', { name: 'Registrar' }),
      )

      await vi.waitFor(() => expect(lendBook).toHaveBeenCalled())
      const sent = vi.mocked(lendBook).mock.calls[0]?.[1] as FormData
      expect([sent.get('bookId'), sent.get('userId')]).toEqual(['ddd', 'inigo'])
      await vi.waitFor(() =>
        expect(navigation.push).toHaveBeenCalledWith('/admin/loans', {
          scroll: false,
        }),
      )
    })
  })
})
