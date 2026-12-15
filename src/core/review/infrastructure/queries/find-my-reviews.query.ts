import type { PrismaClient } from '@prisma/client'

import { MyReviewResponse } from '@/core/review/dto/responses/my-review.response'

export class FindMyReviewsQuery {
  constructor(private readonly prisma: PrismaClient) {}

  /** The reviews this person wrote, the latest first. */
  async with(userId: string): Promise<MyReviewResponse[]> {
    const reviews = await this.prisma.review.findMany({
      include: {
        book: { include: { cover: { select: { updatedAt: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      where: { userId },
    })

    return reviews.map((review) => MyReviewResponse.fromType(review))
  }
}
