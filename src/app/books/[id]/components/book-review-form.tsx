import { Button, Modal } from '@heroui/react'
import { useActionState, useEffect } from 'react'

import { InputForm } from '@/components/form/input-form'
import { ScoreInputForm } from '@/components/form/score-input-form'
import { SubmitButton } from '@/components/form/submit-button'
import { TextareaForm } from '@/components/form/textarea-form'
import { notifySuccess } from '@/components/ui/notices'
import { createReview } from '@/core/review/infrastructure/actions/create-review'
import { FormResponse } from '@/lib/zod/form-response'

interface BookReviewFormProperties {
  bookId: string
  onClose: () => void
}

export function BookReviewForm({ bookId, onClose }: BookReviewFormProperties) {
  const formData = {
    bookId,
    description: '',
    id: '',
    score: '5',
    title: '',
  }

  const [state, action] = useActionState(
    createReview,
    FormResponse.initialState(formData),
  )

  useEffect(() => {
    if (state?.success) {
      notifySuccess(state.message)
    }
  }, [state])

  useEffect(() => {
    if (state?.success) {
      onClose()
    }
  }, [state, onClose])

  return (
    <form action={action} noValidate>
      <input name="bookId" type="hidden" value={state.data.bookId} />
      <Modal.Header className="flex flex-col">
        <h1 className="font-semibold text-lg">Escribe una reseña</h1>
        <p className="font-normal text-muted text-sm">
          Comparte tu opinión sobre este libro.
        </p>
      </Modal.Header>
      <Modal.Body className="flex flex-col gap-6">
        <input name="id" type="hidden" value={state.data.id} />
        <ScoreInputForm defaultValue={'5'} label="Valoración" name="score" />
        <InputForm
          defaultValue={state.data.title}
          isRequired
          label="Título"
          name="title"
          state={state}
        />
        <TextareaForm
          defaultValue={state.data.description}
          isRequired
          label="Descripción"
          name="description"
          state={state}
        />
      </Modal.Body>
      <Modal.Footer>
        <Button
          className="rounded-none"
          onPress={onClose}
          variant="danger-soft"
        >
          Cancelar
        </Button>
        <SubmitButton />
      </Modal.Footer>
    </form>
  )
}
