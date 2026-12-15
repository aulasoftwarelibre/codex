'use server'

import { updateTag } from 'next/cache'
import { ulid } from 'ulid'
import { z } from 'zod'

import { SaveReviewRequest } from '@/core/review/dto/requests/save-review.request'
import { me } from '@/core/user/infrastructure/actions/me'
import { container } from '@/lib/container'
import { FormResponse } from '@/lib/zod/form-response'

export interface SaveReviewForm {
  bookId: string
  description: string
  id: string
  score: string
  title: string
}

const SaveReviewSchema = z.object({
  bookId: z.string().min(1),
  description: z.string().trim().min(3, 'El contenido es demasiado corto'),
  id: z.string(),
  score: z.string().regex(/^[1-5]$/, 'Elige una valoración'),
  title: z.string().trim().min(3, 'El título es demasiado corto'),
})

/** The author is the signed-in user: the form's `id` and `userId` are ignored. */
export async function saveReview(
  previousState: FormResponse<SaveReviewForm>,
  formData: FormData,
): Promise<FormResponse<SaveReviewForm>> {
  const user = await me()

  if (!user?.id) {
    return FormResponse.custom(
      ['general'],
      'Inicia sesión para escribir una reseña.',
      previousState.data,
    )
  }

  const typed = {
    bookId: String(formData.get('bookId') ?? ''),
    description: String(formData.get('description') ?? ''),
    id: previousState.data.id,
    score: String(formData.get('score') ?? ''),
    title: String(formData.get('title') ?? ''),
  }
  const result = SaveReviewSchema.safeParse(typed)

  if (!result.success) {
    return FormResponse.withError(result.error, typed)
  }

  const book = await container.findBook
    .with(result.data.bookId)
    .catch(() => undefined)

  if (!book || book.withdrawal) {
    return FormResponse.custom(
      ['general'],
      'Este libro no está en el catálogo.',
      typed,
    )
  }

  await container.saveReview.with(
    SaveReviewRequest.with({
      ...result.data,
      id: ulid(),
      score: Number(result.data.score),
      userId: user.id,
    }),
  )

  updateTag('books')
  updateTag(`book-${result.data.bookId}`)

  return FormResponse.success(typed, 'Gracias por tu reseña.')
}
