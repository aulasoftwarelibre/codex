import type { Prisma } from '@prisma/client'

export type BookType = Prisma.BookGetPayload<{
  include: {
    cover: { select: { updatedAt: true } }
    loan: { include: { user: true } }
  }
}>
