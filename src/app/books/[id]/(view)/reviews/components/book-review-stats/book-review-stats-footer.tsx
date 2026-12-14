'use client'

import { PencilIcon } from '@heroicons/react/20/solid'
import { Button, Card, Modal, useOverlayState } from '@heroui/react'

import { BookReviewForm } from '@/app/books/[id]/(view)/reviews/components/book-review-form'

interface BookReviewStatsFooterProperties {
  bookId: string
}

export function BookReviewStatsFooter({
  bookId,
}: BookReviewStatsFooterProperties) {
  const state = useOverlayState()

  return (
    <>
      <Card.Footer className="flex w-full flex-col items-start gap-4">
        <Button className="w-full" onClick={state.open} variant="secondary">
          <PencilIcon className="h-4 w-4" />
          Escribir una reseña
        </Button>
        <p className="px-2 text-muted text-sm">
          Comparte tu opinión sobre este libro.
        </p>
      </Card.Footer>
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
