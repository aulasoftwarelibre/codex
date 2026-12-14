import { StarIcon } from '@heroicons/react/20/solid'
import { Card } from '@heroui/react'

import type { ReviewStatsResponse } from '@/core/review/dto/responses/review-stats.response'
import { pluralize } from '@/lib/utils/pluralize'

interface BookReviewStatsHeaderProperties {
  reviewsStats: ReviewStatsResponse[]
}

export function BookReviewStatsHeader({
  reviewsStats,
}: BookReviewStatsHeaderProperties) {
  const totalReviews = countReviews(reviewsStats)
  const totalScore = sumScores(reviewsStats)
  const meanScore = totalReviews > 0 ? totalScore / totalReviews : 0

  return (
    <Card.Header className="flex flex-row items-center gap-2">
      <StarIcon className="h-5 w-5 fill-amber-300" />
      <span className="font-semibold text-lg">{meanScore.toFixed(1)}</span>
      <span className="text-muted">
        • (Basada en {pluralize(totalReviews, 'reseña', 'reseñas')})
      </span>
    </Card.Header>
  )
}

function countReviews(reviewsStats: Readonly<ReviewStatsResponse[]>) {
  return reviewsStats.reduce(
    (accumulator, reviewStats) => accumulator + reviewStats.reviews,
    0,
  )
}

function sumScores(reviewsStats: Readonly<ReviewStatsResponse[]>): number {
  return reviewsStats.reduce(
    (accumulator, reviewStats) =>
      accumulator + reviewStats.reviews * reviewStats.score,
    0,
  )
}
