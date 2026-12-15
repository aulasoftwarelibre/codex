'use client'

import { Modal, useOverlayState } from '@heroui/react'

import { BookReviewForm } from '@/app/books/[id]/components/book-review-form'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Muted } from '@/components/ui/text'

// The old review form, until its own ticket replaces it
export function ReviewFormCard({ bookId }: { bookId: string }) {
  const state = useOverlayState()

  return (
    <>
      <Card className="flex flex-col items-start gap-3 p-5">
        <b>Tu reseña</b>
        <Muted>Comparte tu opinión sobre este libro.</Muted>
        <Button onPress={state.open} size="sm">
          Escribir una reseña
        </Button>
      </Card>
      <Modal>
        <Modal.Backdrop isOpen={state.isOpen} onOpenChange={state.setOpen}>
          <Modal.Container placement="center" size="lg">
            <Modal.Dialog>
              {({ close }) => (
                <BookReviewForm bookId={bookId} onClose={close} />
              )}
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </>
  )
}
