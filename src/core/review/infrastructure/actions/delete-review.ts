'use server'

import { updateTag } from 'next/cache'

import { me } from '@/core/user/infrastructure/actions/me'
import { container } from '@/lib/container'
import { FormResponse } from '@/lib/zod/form-response'

export interface DeleteReviewForm {
  bookId?: string
  id: string
}

/** Only the author or an admin: decided here from the session, not the form. */
export async function deleteReview(
  previousState: FormResponse<DeleteReviewForm>,
  formData: FormData,
): Promise<FormResponse<DeleteReviewForm>> {
  const user = await me()
  const id = String(formData.get('id') ?? '')

  if (!user?.id) {
    return FormResponse.custom(
      ['general'],
      'Inicia sesión para borrar una reseña.',
      previousState.data,
    )
  }

  const deleted = await container.deleteReview.with({
    id,
    isAdmin: user.roles.includes('ROLE_ADMIN'),
    userId: user.id,
  })

  if (!deleted) {
    return FormResponse.custom(
      ['general'],
      'No puedes borrar esta reseña.',
      previousState.data,
    )
  }

  updateTag('books')
  if (previousState.data.bookId) updateTag(`book-${previousState.data.bookId}`)

  return FormResponse.success(previousState.data, 'Reseña eliminada.')
}
