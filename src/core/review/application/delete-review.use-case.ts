import type { Reviews } from '@/core/review/domain/services/reviews.repository'

export class DeleteReviewUseCase {
  constructor(private readonly reviews: Reviews) {}

  /** Admins delete anyone's review; anyone else only their own. */
  async with(command: { id: string; isAdmin: boolean; userId: string }) {
    return this.reviews.remove(
      command.id,
      command.isAdmin ? undefined : command.userId,
    )
  }
}
