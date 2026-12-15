import type { PrismaClient } from '@prisma/client'

import type { Review } from '@/core/review/domain/model/review.entity'
import type { Reviews } from '@/core/review/domain/services/reviews.repository'
import { ReviewPublisher } from '@/core/review/infrastructure/persistence/review.publisher'

export class ReviewsPrisma implements Reviews {
  private publisher: ReviewPublisher

  constructor(readonly prisma: PrismaClient) {
    this.publisher = new ReviewPublisher(prisma)
  }

  async remove(id: string, authorId?: string): Promise<boolean> {
    const { count } = await this.prisma.review.deleteMany({
      where: { id, ...(authorId && { userId: authorId }) },
    })

    return count > 0
  }

  async save(review: Review): Promise<void> {
    return this.publisher.mergeObjectContext(review).commit()
  }
}
