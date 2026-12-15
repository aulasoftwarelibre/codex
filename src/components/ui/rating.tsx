import { Icon } from '@/components/ui/icon'
import { cx } from '@/lib/utils/cx'
import { pluralize } from '@/lib/utils/pluralize'

const oneDecimal = new Intl.NumberFormat('es-ES', {
  maximumFractionDigits: 1,
  minimumFractionDigits: 1,
})

const reviewCount = (reviews: number) => pluralize(reviews, 'reseña', 'reseñas')

interface StarsProperties {
  size?: number
  value: number
}

export function Stars({ size = 16, value }: StarsProperties) {
  // 3.96 is shown as 4,0, so it draws four stars
  const filled = Math.floor(Math.round(value * 10) / 10)

  return (
    <span
      aria-label={`${value.toLocaleString('es-ES', { maximumFractionDigits: 1 })} de 5`}
      className="rate"
      role="img"
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <span className={star <= filled ? 'text-star' : 'text-edge'} key={star}>
          <Icon name="star" size={size} />
        </span>
      ))}
    </span>
  )
}

interface RatingProperties {
  average: number
  className?: string
  reviews: number
  reviewsHref?: string
  size?: 'sm' | 'md' | 'lg'
}

export function Rating({
  average,
  className,
  reviews,
  reviewsHref,
  size = 'sm',
}: RatingProperties) {
  const score = reviews > 0 ? oneDecimal.format(average) : '—'

  if (size !== 'lg') {
    return (
      <span
        aria-label={
          reviews > 0 ? `${score} de 5, ${reviewCount(reviews)}` : 'Sin reseñas'
        }
        className={cx(size === 'sm' ? 'rate' : 'rate-md', className)}
        role="img"
      >
        {size === 'sm' ? (
          <Icon name="star" size={14} />
        ) : (
          reviews > 0 && <Stars value={average} />
        )}
        {size === 'sm' ? score : <b>{score}</b>}
        <span className="font-normal text-mut">({reviews})</span>
      </span>
    )
  }

  const count = reviews > 0 ? reviewCount(reviews) : 'Sin reseñas'

  return (
    <span className={cx('rate-lg', className)}>
      {reviews > 0 && (
        <>
          <Stars value={average} />
          <b aria-hidden="true">{score}</b>
        </>
      )}
      {reviewsHref ? (
        <a href={reviewsHref}>{count}</a>
      ) : (
        <span className="text-mut">{count}</span>
      )}
    </span>
  )
}

type ScoreCounts = readonly { reviews: number; score: number }[]

/** The average of every review, and how many there are. */
export function averageScore(counts: ScoreCounts) {
  const total = counts.reduce((sum, { reviews }) => sum + reviews, 0)
  const points = counts.reduce(
    (sum, { reviews, score }) => sum + reviews * score,
    0,
  )

  return { average: total > 0 ? points / total : 0, total }
}

interface ScoreSpreadProperties {
  className?: string
  /** How many reviews gave each score. */
  counts: ScoreCounts
}

/** The average and how many reviews gave each score, from 5 to 1. */
export function ScoreSpread({ className, counts }: ScoreSpreadProperties) {
  const { average, total } = averageScore(counts)
  const byScore = [5, 4, 3, 2, 1].map((score) => ({
    reviews: counts.find((count) => count.score === score)?.reviews ?? 0,
    score,
  }))

  return (
    <div className={cx('flex flex-col gap-2.5', className)}>
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="score-big">
          {total > 0 ? oneDecimal.format(average) : '—'}
        </span>
        <span className="text-mut">
          {total > 0 ? `de 5, con ${reviewCount(total)}` : 'Sin reseñas'}
        </span>
      </div>
      <ul aria-label="Reparto de valoraciones" className="dist">
        {byScore.map(({ reviews, score }) => (
          <li key={score}>
            <span aria-hidden="true">{score}</span>
            <span aria-hidden="true" className="bar">
              <span
                style={{ width: `${total > 0 ? (reviews / total) * 100 : 0}%` }}
              />
            </span>
            <span aria-hidden="true">{reviews}</span>
            <span className="sr-only">
              {pluralize(score, 'estrella', 'estrellas')}:{' '}
              {reviewCount(reviews)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
