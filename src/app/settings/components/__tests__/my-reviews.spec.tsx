import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { MyReviews } from '@/app/settings/components/my-reviews'
import type { MyReviewResponse } from '@/core/review/dto/responses/my-review.response'
import { deleteReview } from '@/core/review/infrastructure/actions/delete-review'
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

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const reviews: MyReviewResponse[] = [
  {
    authors: ['Richard Stallman'],
    bookId: 'free',
    bookTitle: 'Free Software, Free Society',
    description: 'Se lee de un tirón',
    id: 'r-1',
    score: 5,
    title: 'Imprescindible para entender el porqué',
    withdrawn: false,
  },
  {
    authors: ['Robert C. Martin'],
    bookId: 'clean',
    bookTitle: 'Clean Code',
    description: 'Vale la pena',
    id: 'r-2',
    score: 4,
    title: 'Los primeros capítulos valen el libro entero',
    withdrawn: false,
  },
]

const section = () => screen.getByRole('region', { name: 'Mis reseñas' })

describe('MyReviews', () => {
  it('says so when there are no reviews', () => {
    render(<MyReviews reviews={[]} />)

    expect(
      within(section()).getByText('Aún no has escrito ninguna reseña.'),
    ).toBeTruthy()
  })

  it('shows the book, the score and the title of each review, and leads to the book', () => {
    render(<MyReviews reviews={reviews} />)

    const link = within(section()).getByRole('link', { name: 'Clean Code' })
    expect(link.getAttribute('href')).toBe('/books/clean')
    expect(within(section()).getByRole('img', { name: '4 de 5' })).toBeTruthy()
    expect(
      within(section()).getByText(
        'Los primeros capítulos valen el libro entero',
      ),
    ).toBeTruthy()
  })

  it('keeps the review of a withdrawn book, without leading to it or letting it change', () => {
    render(
      <MyReviews
        reviews={[{ ...(reviews[1] as MyReviewResponse), withdrawn: true }]}
      />,
    )

    expect(within(section()).getByText('Clean Code')).toBeTruthy()
    expect(within(section()).queryByRole('link')).toBeNull()
    expect(
      within(section()).queryByRole('button', { name: 'Editar' }),
    ).toBeNull()
    expect(
      within(section()).getByRole('button', { name: 'Eliminar' }),
    ).toBeTruthy()
  })

  it('opens the review ready to change', async () => {
    render(<MyReviews reviews={reviews} />)

    await userEvent.click(
      within(section())
        .getAllByRole('button', { name: 'Editar' })
        .at(1) as HTMLElement,
    )

    const dialog = screen.getByRole('dialog')
    expect(
      (within(dialog).getByLabelText('Título de la reseña') as HTMLInputElement)
        .value,
    ).toBe('Los primeros capítulos valen el libro entero')
    expect(
      (within(dialog).getByLabelText('Descripción') as HTMLTextAreaElement)
        .value,
    ).toBe('Vale la pena')
  })

  it('asks before deleting, and deletes the review confirmed', async () => {
    vi.mocked(deleteReview).mockResolvedValue(
      FormResponse.success({ id: 'r-1' }, 'Reseña eliminada.'),
    )
    render(<MyReviews reviews={reviews} />)

    await userEvent.click(
      within(section())
        .getAllByRole('button', { name: 'Eliminar' })
        .at(0) as HTMLElement,
    )
    expect(deleteReview).not.toHaveBeenCalled()

    await userEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: 'Eliminar',
      }),
    )

    await waitFor(() => expect(deleteReview).toHaveBeenCalledTimes(1))
    const data = vi.mocked(deleteReview).mock.calls.at(0)?.at(1) as FormData
    expect(data.get('id')).toBe('r-1')
  })
})
