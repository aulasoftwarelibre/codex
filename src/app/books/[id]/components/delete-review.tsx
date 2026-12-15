'use client'

import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/dialog'
import { notifyError, notifySuccess } from '@/components/ui/notices'
import { Muted } from '@/components/ui/text'
import { deleteReview } from '@/core/review/infrastructure/actions/delete-review'
import { FormResponse } from '@/lib/zod/form-response'

interface DeleteReviewProperties {
  bookId: string
  id: string
  /** Of the person who reads the page, not somebody else's. */
  mine?: boolean
}

/** Asks first, and the server decides whether the person may delete it. */
export function DeleteReview({ bookId, id, mine }: DeleteReviewProperties) {
  const [isOpen, setOpen] = useState(false)

  async function confirm() {
    const data = new FormData()
    data.set('id', id)
    const result = await deleteReview(
      FormResponse.initialState({ bookId, id }),
      data,
    )

    if (result.success) {
      notifySuccess(result.message)
    } else {
      notifyError(result.errors[0]?.message ?? 'Error')
    }
    setOpen(false)
  }

  return (
    <>
      <Button onPress={() => setOpen(true)} size="sm" variant="bad">
        {mine ? 'Eliminar mi reseña' : 'Eliminar'}
      </Button>
      <ConfirmDialog
        action={confirm}
        confirmLabel="Eliminar"
        isOpen={isOpen}
        onClose={() => setOpen(false)}
        pendingLabel="Eliminando"
        title="¿Eliminar la reseña?"
      >
        <Muted>Esta acción no se puede deshacer.</Muted>
      </ConfirmDialog>
    </>
  )
}
