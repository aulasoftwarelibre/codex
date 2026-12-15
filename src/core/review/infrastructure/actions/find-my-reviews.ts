'use server'

import type { MyReviewResponse } from '@/core/review/dto/responses/my-review.response'
import { me } from '@/core/user/infrastructure/actions/me'
import { container } from '@/lib/container'

/** Only the signed-in person's own reviews: the user comes from the session. */
export async function findMyReviews(): Promise<MyReviewResponse[]> {
  const user = await me()

  return user ? container.findMyReviews.with(user.id) : []
}
