import { Card, Label, ProgressBar } from '@heroui/react'

import type { ReviewStatsResponse } from '@/core/review/dto/responses/review-stats.response'
import { pluralize } from '@/lib/utils/pluralize'

interface BookReviewStatsBodyProperties {
  reviewsStats: ReviewStatsResponse[]
}

export function BookReviewStatsBody({
  reviewsStats,
}: BookReviewStatsBodyProperties) {
  const totalReviews = countReviews(reviewsStats)

  const progressBars = reviewsStats.map((reviewStats) => (
    <ProgressBar
      color="warning"
      key={reviewStats.score}
      maxValue={totalReviews > 0 ? totalReviews : 100}
      value={reviewStats.reviews}
    >
      <Label>{pluralize(reviewStats.score, 'estrella', 'estrellas')}</Label>
      <ProgressBar.Output />
      <ProgressBar.Track>
        <ProgressBar.Fill />
      </ProgressBar.Track>
    </ProgressBar>
  ))

  return (
    <Card.Content className="flex flex-col gap-2">{progressBars}</Card.Content>
  )
}

function countReviews(reviewsStats: Readonly<ReviewStatsResponse[]>) {
  return reviewsStats.reduce(
    (accumulator, reviewStats) => accumulator + reviewStats.reviews,
    0,
  )
}
