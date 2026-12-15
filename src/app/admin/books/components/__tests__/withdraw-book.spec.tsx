import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  RestoreBook,
  WithdrawBook,
} from '@/app/admin/books/components/withdraw-book'
import { notifyError, notifySuccess } from '@/components/ui/notices'
import {
  restoreBook,
  returnAndWithdrawBook,
  withdrawBook,
} from '@/core/book/infrastructure/actions/withdraw-book'
import { FormResponse } from '@/lib/zod/form-response'

vi.mock('server-only', () => ({}))
vi.mock('@/core/book/infrastructure/actions/withdraw-book', () => ({
  restoreBook: vi.fn(),
  returnAndWithdrawBook: vi.fn(),
  withdrawBook: vi.fn(),
}))
vi.mock('@/components/ui/notices', () => ({
  notifyError: vi.fn(),
  notifySuccess: vi.fn(),
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const NOW = new Date('2026-12-14T10:00:00Z')

const clean = { id: 'clean', title: 'Clean Code' }

const lent = {
  id: 'free',
  loan: {
    id: 'l1',
    startsAt: new Date('2026-11-03T10:00:00Z'),
    user: { id: 'lucia', image: '', name: 'Lucía Romero' },
  },
  title: 'Free Software, Free Society',
}

describe('WithdrawBook', () => {
  it('asks for the reason and the note, and withdraws the book', async () => {
    vi.mocked(withdrawBook).mockResolvedValue(
      FormResponse.success(
        { bookId: 'clean', reason: 'DAMAGED' },
        'El libro se ha dado de baja.',
      ),
    )
    const user = userEvent.setup()
    render(<WithdrawBook book={clean} now={NOW} />)

    await user.click(screen.getByRole('button', { name: 'Dar de baja' }))
    const dialog = screen.getByRole('alertdialog', {
      name: '¿Dar de baja «Clean Code»?',
    })
    expect(dialog.textContent).toContain(
      'podrás restaurarlo desde Gestión, en «De baja»',
    )
    await user.click(within(dialog).getByRole('button', { name: /Motivo/ }))
    await user.click(screen.getByRole('option', { name: 'Deteriorado' }))
    await user.type(within(dialog).getByLabelText('Nota'), 'Se mojó')
    await user.click(
      within(dialog).getByRole('button', { name: 'Dar de baja' }),
    )

    await waitFor(() =>
      expect(notifySuccess).toHaveBeenCalledWith(
        'El libro se ha dado de baja.',
      ),
    )
    const data = vi.mocked(withdrawBook).mock.calls[0]?.[1] as FormData
    expect(data.get('bookId')).toBe('clean')
    expect(data.get('reason')).toBe('DAMAGED')
    expect(data.get('note')).toBe('Se mojó')
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('takes "Perdido" as the reason unless another is chosen', async () => {
    vi.mocked(withdrawBook).mockResolvedValue(
      FormResponse.success({ bookId: 'clean', reason: 'LOST' }, 'Hecho.'),
    )
    const user = userEvent.setup()
    render(<WithdrawBook book={clean} now={NOW} />)

    await user.click(screen.getByRole('button', { name: 'Dar de baja' }))
    const dialog = screen.getByRole('alertdialog')
    await user.click(
      within(dialog).getByRole('button', { name: 'Dar de baja' }),
    )

    await waitFor(() => expect(withdrawBook).toHaveBeenCalled())
    const data = vi.mocked(withdrawBook).mock.calls[0]?.[1] as FormData
    expect(data.get('reason')).toBe('LOST')
  })

  it('tells what went wrong and stays open', async () => {
    vi.mocked(withdrawBook).mockResolvedValue(
      FormResponse.custom(
        ['general'],
        'Este libro está prestado: antes hay que registrar su devolución.',
        { bookId: 'clean', reason: 'LOST' },
      ),
    )
    const user = userEvent.setup()
    render(<WithdrawBook book={clean} now={NOW} />)

    await user.click(screen.getByRole('button', { name: 'Dar de baja' }))
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: 'Dar de baja',
      }),
    )

    await waitFor(() =>
      expect(notifyError).toHaveBeenCalledWith(
        'Este libro está prestado: antes hay que registrar su devolución.',
      ),
    )
    expect(screen.getByRole('alertdialog')).toBeTruthy()
  })

  it('shows who has a book on loan and offers to return and withdraw it', async () => {
    vi.mocked(returnAndWithdrawBook).mockResolvedValue(
      FormResponse.success(
        { bookId: 'free', reason: 'LOST' },
        'El libro se ha devuelto y dado de baja.',
      ),
    )
    const onWithdrawn = vi.fn()
    const user = userEvent.setup()
    render(<WithdrawBook book={lent} now={NOW} onWithdrawn={onWithdrawn} />)

    await user.click(screen.getByRole('button', { name: 'Dar de baja' }))

    const dialog = screen.getByRole('alertdialog', {
      name: 'Este libro está prestado',
    })
    expect(dialog.textContent).toContain(
      'Para dar de baja «Free Software, Free Society» antes hay que registrar su devolución.',
    )
    expect(dialog.textContent).toContain('Lucía Romero')
    expect(dialog.textContent).toContain('hace 41 días')
    expect(dialog.textContent).toContain('con el motivo «Perdido»')
    await user.type(within(dialog).getByLabelText('Nota'), 'No aparece')
    await user.click(
      within(dialog).getByRole('button', { name: 'Devolver y dar de baja' }),
    )

    await waitFor(() =>
      expect(notifySuccess).toHaveBeenCalledWith(
        'El libro se ha devuelto y dado de baja.',
      ),
    )
    const data = vi.mocked(returnAndWithdrawBook).mock.calls[0]?.[1] as FormData
    expect(data.get('bookId')).toBe('free')
    expect(data.get('reason')).toBe('LOST')
    expect(data.get('note')).toBe('No aparece')
    expect(withdrawBook).not.toHaveBeenCalled()
    expect(onWithdrawn).toHaveBeenCalled()
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('tells the admin when the book was returned in the meantime', async () => {
    vi.mocked(returnAndWithdrawBook).mockResolvedValue(
      FormResponse.custom(['general'], 'Este libro ya no está prestado.', {
        bookId: 'free',
        reason: 'LOST',
      }),
    )
    const user = userEvent.setup()
    render(<WithdrawBook book={lent} now={NOW} />)

    await user.click(screen.getByRole('button', { name: 'Dar de baja' }))
    await user.click(
      screen.getByRole('button', { name: 'Devolver y dar de baja' }),
    )

    await waitFor(() =>
      expect(notifyError).toHaveBeenCalledWith(
        'Este libro ya no está prestado.',
      ),
    )
    expect(screen.getByRole('alertdialog')).toBeTruthy()
  })
})

describe('RestoreBook', () => {
  it('restores the book at once', async () => {
    vi.mocked(restoreBook).mockResolvedValue(
      FormResponse.success({ bookId: 'clean' }, 'El libro se ha restaurado.'),
    )
    render(<RestoreBook bookId="clean" />)

    await userEvent.click(screen.getByRole('button', { name: 'Restaurar' }))

    await waitFor(() =>
      expect(notifySuccess).toHaveBeenCalledWith('El libro se ha restaurado.'),
    )
    const data = vi.mocked(restoreBook).mock.calls[0]?.[1] as FormData
    expect(data.get('bookId')).toBe('clean')
  })
})
