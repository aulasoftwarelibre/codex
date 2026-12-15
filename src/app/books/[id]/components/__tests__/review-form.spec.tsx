import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  ReviewForm,
  ReviewInvitation,
} from '@/app/books/[id]/components/review-form'
import { deleteReview } from '@/core/review/infrastructure/actions/delete-review'
import { saveReview } from '@/core/review/infrastructure/actions/save-review'
import { FormResponse } from '@/lib/zod/form-response'

vi.mock('server-only', () => ({}))
vi.mock('@/core/review/infrastructure/actions/save-review', () => ({
  saveReview: vi.fn(),
}))
vi.mock('@/core/review/infrastructure/actions/delete-review', () => ({
  deleteReview: vi.fn(),
}))
vi.mock('@/components/ui/notices', () => ({
  notifyError: vi.fn(),
  notifySuccess: vi.fn(),
}))

const own = {
  description: 'Se lee de un tirón',
  id: 'review-1',
  score: 4,
  title: 'Muy bueno',
}

describe('ReviewForm', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('should start empty for someone with no review', () => {
    render(<ReviewForm bookId="book" />)

    expect(
      (screen.getByLabelText('Título de la reseña') as HTMLInputElement).value,
    ).toBe('')
    expect(screen.getByRole('button', { name: 'Publicar reseña' })).toBeTruthy()
    expect(
      screen.queryByRole('button', { name: 'Eliminar mi reseña' }),
    ).toBeNull()
  })

  it('should open with the review the user already has', () => {
    render(<ReviewForm bookId="book" own={own} />)

    expect(
      (screen.getByLabelText('Título de la reseña') as HTMLInputElement).value,
    ).toBe('Muy bueno')
    expect(
      (screen.getByLabelText('Descripción') as HTMLTextAreaElement).value,
    ).toBe('Se lee de un tirón')
    expect(
      (screen.getByRole('radio', { name: '4 de 5' }) as HTMLInputElement)
        .checked,
    ).toBe(true)
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeTruthy()
  })

  it('should send the changes', async () => {
    vi.mocked(saveReview).mockResolvedValue(
      FormResponse.success(
        { bookId: 'book', description: '', id: '', score: '4', title: '' },
        'Gracias por tu reseña.',
      ),
    )
    render(<ReviewForm bookId="book" own={own} />)

    fireEvent.change(screen.getByLabelText('Título de la reseña'), {
      target: { value: 'Otro título' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() => expect(saveReview).toHaveBeenCalled())
    const data = vi.mocked(saveReview).mock.calls[0]?.[1] as FormData
    expect(data.get('title')).toBe('Otro título')
    expect(data.get('bookId')).toBe('book')
  })

  it('should ask before deleting, and not delete if cancelled', async () => {
    render(<ReviewForm bookId="book" own={own} />)

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar mi reseña' }))

    const dialog = await screen.findByRole('alertdialog')
    expect(deleteReview).not.toHaveBeenCalled()
    fireEvent.click(dialog.querySelector('button.alt') as HTMLButtonElement)
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(deleteReview).not.toHaveBeenCalled()
  })

  it('should delete once confirmed', async () => {
    vi.mocked(deleteReview).mockResolvedValue(
      FormResponse.success({ id: own.id }, 'Reseña eliminada.'),
    )
    render(<ReviewForm bookId="book" own={own} />)

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar mi reseña' }))
    const dialog = await screen.findByRole('alertdialog')
    fireEvent.click(
      Array.from(dialog.querySelectorAll('button')).find(
        (button) => button.textContent === 'Eliminar',
      ) as HTMLButtonElement,
    )

    await waitFor(() => expect(deleteReview).toHaveBeenCalled())
    const data = vi.mocked(deleteReview).mock.calls.at(0)?.at(1) as FormData
    expect(data.get('id')).toBe(own.id)
  })

  it('should invite visitors to sign in instead of showing the form', () => {
    render(<ReviewInvitation />)

    expect(
      screen.getByRole('link', { name: 'Iniciar sesión' }).getAttribute('href'),
    ).toBe('/signin')
    expect(screen.queryByLabelText('Título de la reseña')).toBeNull()
  })
})
