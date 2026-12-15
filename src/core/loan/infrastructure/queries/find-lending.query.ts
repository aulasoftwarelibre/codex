import type { PrismaClient } from '@prisma/client'

import type {
  LendableBook,
  LendableMember,
} from '@/core/loan/dto/responses/lending.response'

const RESULTS = 8

const fold = (text: string) =>
  text
    .normalize('NFD')
    .replaceAll(/\p{Diacritic}/gu, '')
    .toLowerCase()

/** What an admin picks from to lend a book: the available books and the members. */
export class FindLendingQuery {
  constructor(private readonly prisma: PrismaClient) {}

  async isMember(userId: string): Promise<boolean> {
    const count = await this.prisma.user.count({
      where: { id: userId, roles: { has: 'ROLE_MEMBER' } },
    })

    return count > 0
  }

  async book(id: string): Promise<LendableBook | undefined> {
    const row = await this.prisma.book.findFirst({
      where: { id, state: 'AVAILABLE' },
    })

    return row ? toBook(row) : undefined
  }

  /** Available books whose title, authors or ISBN hold every word typed. */
  async books(query: string): Promise<LendableBook[]> {
    const words = fold(query).split(/\s+/).filter(Boolean)
    const rows = await this.prisma.book.findMany({
      orderBy: { title: 'asc' },
      where: { state: 'AVAILABLE' },
    })

    return rows
      .filter((row) => {
        const haystack = fold(
          `${row.title} ${row.authors.join(' ')} ${row.isbn ?? ''}`,
        )

        return words.every((word) => haystack.includes(word))
      })
      .slice(0, RESULTS)
      .map(toBook)
  }

  async members(): Promise<LendableMember[]> {
    const rows = await this.prisma.user.findMany({
      where: { roles: { has: 'ROLE_MEMBER' } },
    })

    return rows
      .map((row) => ({
        email: row.email ?? '',
        id: row.id,
        name: row.name || row.email || '',
      }))
      .sort((a, b) => fold(a.name).localeCompare(fold(b.name)))
  }
}

const toBook = (row: {
  authors: string[]
  id: string
  isbn: string | null
  title: string
}): LendableBook => ({
  authors: row.authors,
  id: row.id,
  ...(row.isbn ? { isbn: row.isbn } : {}),
  title: row.title,
})
