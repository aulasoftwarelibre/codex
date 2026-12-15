import type { Review } from '@/core/review/domain/model/review.entity'

export interface Reviews {
  /** Removes the review, when it belongs to `authorId` if one is given. */
  remove(id: string, authorId?: string): Promise<boolean>
  /** One review per user and book: a second one replaces the first. */
  save(review: Review): Promise<void>
}
