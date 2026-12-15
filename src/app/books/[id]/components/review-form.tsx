'use client'

import { useActionState } from 'react'

import { DeleteReview } from '@/app/books/[id]/components/delete-review'
import { LinkButton } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { TextAreaField, TextField } from '@/components/ui/fields'
import { Form, SubmitButton } from '@/components/ui/form'
import { notifySuccess } from '@/components/ui/notices'
import { ScoreInput } from '@/components/ui/score-input'
import { Muted } from '@/components/ui/text'
import {
  type SaveReviewForm,
  saveReview,
} from '@/core/review/infrastructure/actions/save-review'
import { FormResponse, fieldError } from '@/lib/zod/form-response'

interface ReviewFormProperties {
  bookId: string
  /** The signed-in user's review of this book, if they have one. */
  own?: {
    description: string
    id: string
    score: number
    title: string
  }
}

/** Writes the user's review, or changes it when there already is one. */
export function ReviewForm({ bookId, own }: ReviewFormProperties) {
  const [state, action] = useActionState(
    async (previous: FormResponse<SaveReviewForm>, data: FormData) => {
      const response = await saveReview(previous, data)
      if (response.success) notifySuccess(response.message)

      return response
    },
    FormResponse.initialState<SaveReviewForm>({
      bookId,
      description: own?.description ?? '',
      id: own?.id ?? '',
      score: String(own?.score ?? 5),
      title: own?.title ?? '',
    }),
  )

  const general = fieldError(state, 'general')

  return (
    <Card
      as="section"
      aria-label="Tu reseña"
      className="flex flex-col gap-3 p-5"
    >
      <b>Tu reseña</b>
      <Form action={action} className="flex flex-col gap-3">
        <input name="bookId" type="hidden" value={bookId} />
        <ScoreInput
          defaultValue={Number(state.data.score)}
          label="Valoración"
          name="score"
          state={state}
        />
        <TextField
          defaultValue={state.data.title}
          hideLabel
          isRequired
          label="Título de la reseña"
          name="title"
          placeholder="Título"
          state={state}
        />
        <TextAreaField
          defaultValue={state.data.description}
          hideLabel
          isRequired
          label="Descripción"
          name="description"
          placeholder="Cuéntanos qué te ha parecido"
          state={state}
        />
        {general && (
          <p className="err" role="alert">
            {general}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {own ? <DeleteReview bookId={bookId} id={own.id} mine /> : <span />}
          <SubmitButton size="sm">
            {own ? 'Guardar cambios' : 'Publicar reseña'}
          </SubmitButton>
        </div>
      </Form>
    </Card>
  )
}

export function ReviewInvitation() {
  return (
    <Card
      as="section"
      aria-label="Tu reseña"
      className="flex flex-col items-start gap-2 p-5"
    >
      <b>Tu reseña</b>
      <Muted>Inicia sesión para escribir una reseña de este libro.</Muted>
      <LinkButton href="/signin" size="sm" variant="alt">
        Iniciar sesión
      </LinkButton>
    </Card>
  )
}
