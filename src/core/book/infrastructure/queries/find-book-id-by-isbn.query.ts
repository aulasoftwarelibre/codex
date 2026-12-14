import type { PrismaClient } from '@prisma/client'

export class FindBookIdByIsbnQuery {
  constructor(private readonly prisma: PrismaClient) {}

  async with(isbn: string): Promise<string | undefined> {
    const book = await this.prisma.book.findUnique({
      select: { id: true },
      where: { isbn },
    })

    return book?.id
  }
}
