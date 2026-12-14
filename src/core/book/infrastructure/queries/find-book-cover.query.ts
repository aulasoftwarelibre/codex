import type { PrismaClient } from '@prisma/client'

export interface BookCoverResponse {
  contentType: string
  data: Uint8Array
}

export class FindBookCoverQuery {
  constructor(private readonly prisma: PrismaClient) {}

  async with(bookId: string): Promise<BookCoverResponse | undefined> {
    const cover = await this.prisma.bookCover.findUnique({
      select: { contentType: true, data: true },
      where: { bookId },
    })

    return cover ?? undefined
  }
}
