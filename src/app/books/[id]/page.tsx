import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { BookSheet } from '@/app/books/[id]/components/book-sheet'
import {
  ReviewForm,
  ReviewInvitation,
} from '@/app/books/[id]/components/review-form'
import { SITE_NAME, SITE_OPEN_GRAPH } from '@/app/shared-metadata'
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

  if (!book) {
    return { title: SITE_NAME }
  }

  const authors = book.authors.join(', ')

  return {
    description: authors,
    openGraph: {
      ...SITE_OPEN_GRAPH,
      description: authors,
      images: [book.image],
      title: book.title,
      type: 'book',
    },
    title: `${book.title} | ${SITE_NAME}`,
    // Covers are portrait: the large card would crop them
    twitter: { card: 'summary' },
  }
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
