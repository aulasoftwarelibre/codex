'use client'

import { useState } from 'react'

import { DeleteReview } from '@/app/books/[id]/components/delete-review'
import { ReviewForm } from '@/app/books/[id]/components/review-form'
import { LoanRows, ReviewRow } from '@/components/ui/book-tile'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { Heading, Muted } from '@/components/ui/text'
import type { MyReviewResponse } from '@/core/review/dto/responses/my-review.response'

interface MyReviewsProperties {
  reviews: readonly MyReviewResponse[]
}

/** The reviews of the person, to change or delete. */
export function MyReviews({ reviews }: MyReviewsProperties) {
  const [editing, setEditing] = useState<MyReviewResponse>()

  return (
    <Card
      as="section"
      aria-label="Mis reseñas"
      className="p-6"
      id="mis-resenas"
    >
      <Heading as="h2" className="mb-3">
        Mis reseñas
      </Heading>
      {reviews.length === 0 ? (
        <Muted>Aún no has escrito ninguna reseña.</Muted>
      ) : (
        <LoanRows>
          {reviews.map((review) => (
            <ReviewRow
              actions={
                <>
                  {!review.withdrawn && (
                    <Button
                      onPress={() => setEditing(review)}
                      size="sm"
                      variant="alt"
                    >
                      Editar
                    </Button>
                  )}
                  <DeleteReview bookId={review.bookId} id={review.id} />
                </>
              }
              book={{ id: review.bookId, title: review.bookTitle }}
              href={review.withdrawn ? undefined : `/books/${review.bookId}`}
              key={review.id}
              score={review.score}
              title={review.title}
            />
          ))}
        </LoanRows>
      )}
      <Dialog
        isOpen={!!editing}
        onClose={() => setEditing(undefined)}
        title={editing ? `Tu reseña de ${editing.bookTitle}` : ''}
      >
        {editing && (
          <ReviewForm
            bookId={editing.bookId}
            dialog={{ onClose: () => setEditing(undefined) }}
            key={editing.id}
            own={editing}
          />
        )}
      </Dialog>
    </Card>
  )
}
