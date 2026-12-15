import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { BookSheet } from '@/app/books/[id]/components/book-sheet'
import {
  ReviewForm,
  ReviewInvitation,
} from '@/app/books/[id]/components/review-form'
import { findBook } from '@/core/book/infrastructure/actions/find-book'
import { getHistoricalLoans } from '@/core/loan/infrastructure/actions/get-historical-loans'
import { getReviewStats } from '@/core/review/infrastructure/actions/get-review-stats'
import { getReviews } from '@/core/review/infrastructure/actions/get-reviews'
import { me } from '@/core/user/infrastructure/actions/me'

interface PageProperties {
  params: Promise<{ id: string }>
}

export async function generateMetadata({
  params,
}: PageProperties): Promise<Metadata> {
  const book = await findBook((await params).id)

  return { title: book ? `${book.title} | Codex` : 'Codex' }
}

export default async function Page({ params }: PageProperties) {
  const { id } = await params
  const book = await findBook(id)

  if (!book) {
    return notFound()
  }

  const [user, reviews, stats, history] = await Promise.all([
    me(),
    getReviews(id),
    getReviewStats(id),
    getHistoricalLoans(id),
  ])

  const own = user && reviews.find((review) => review.user.id === user.id)

  return (
    <BookSheet
      book={book}
      history={history}
      now={new Date()}
      reviewForm={
        user ? (
          <ReviewForm bookId={id} key={own?.id ?? 'new'} own={own} />
        ) : (
          <ReviewInvitation />
        )
      }
      reviews={reviews}
      stats={stats}
      user={user}
    />
  )
}
