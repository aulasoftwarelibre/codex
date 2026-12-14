import type { PrismaClient } from '@prisma/client'

import type { Cover } from '@/core/book/domain/model/cover'
import type { BookCovers } from '@/core/book/domain/services/book-covers.repository'
import type { BookId } from '@/core/common/domain/value-objects/book-id'

export class BookCoversPrisma implements BookCovers {
  constructor(private readonly prisma: PrismaClient) {}

  async save(bookId: BookId, cover: Cover): Promise<void> {
    const data = Buffer.from(cover.data)

    await this.prisma.$executeRaw`
      INSERT INTO "BookCover" ("bookId", "contentType", "data", "updatedAt")
      VALUES (${bookId.value}, ${cover.contentType}, ${data}, ${new Date()})
      ON CONFLICT ("bookId") DO UPDATE
      SET "contentType" = EXCLUDED."contentType",
          "data" = EXCLUDED."data",
          "updatedAt" = EXCLUDED."updatedAt"`
  }
}
