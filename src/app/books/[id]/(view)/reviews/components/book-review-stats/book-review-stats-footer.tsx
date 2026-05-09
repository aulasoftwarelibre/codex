'use client'

import { PencilIcon } from '@heroicons/react/20/solid'
import { Button } from '@heroui/button'
import { CardFooter } from '@heroui/card'
import { Modal, ModalContent } from '@heroui/modal'
import { useDisclosure } from '@heroui/use-disclosure'

import { BookReviewForm } from '@/app/books/[id]/(view)/reviews/components/book-review-form'

interface BookReviewStatsFooterProperties {
  bookId: string
}

export function BookReviewStatsFooter({
  bookId,
}: BookReviewStatsFooterProperties) {
  const { isOpen, onOpen, onOpenChange } = useDisclosure()

  return (
    <>
      <CardFooter className="flex w-full flex-col items-start gap-4">
        <Button
          fullWidth
          onClick={onOpen}
          radius="full"
          startContent={<PencilIcon className="h-4 w-4" />}
          variant="bordered"
        >
          Escribir una reseña
        </Button>
        <p className="px-2 text-default-500 text-small">
          Comparte tu opinión sobre este libro.
        </p>
      </CardFooter>
      <Modal
        isOpen={isOpen}
        onOpenChange={onOpenChange}
        placement="center"
        size="xl"
      >
        <ModalContent>
          {(onClose) => <BookReviewForm bookId={bookId} onClose={onClose} />}
        </ModalContent>
      </Modal>
    </>
  )
}
