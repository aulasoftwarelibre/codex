import type { PrismaClient } from '@prisma/client'

import {
  type CatalogRequest,
  type CatalogScore,
  type CatalogState,
  catalogScores,
  catalogStates,
} from '@/core/book/dto/requests/catalog.request'
import {
  BookResponse,
  GENERIC_COVER,
} from '@/core/book/dto/responses/book.response'
import type {
  CatalogBook,
  CatalogResponse,
} from '@/core/book/dto/responses/catalog.response'

const fold = (text: string) =>
  text
    .normalize('NFD')
    .replaceAll(/\p{Diacritic}/gu, '')
    .toLowerCase()

const minimum: Record<CatalogScore, number> = { '4': 4, '4.5': 4.5, any: 0 }

const byText = (a: string, b: string) => a.localeCompare(b, 'es')

const sorts: Record<
  CatalogRequest['sort'],
  (a: CatalogBook, b: CatalogBook) => number
> = {
  author: (a, b) => byText(a.authors[0] ?? '', b.authors[0] ?? ''),
  reviews: (a, b) => b.reviews - a.reviews,
  score: (a, b) => (b.score ?? 0) - (a.score ?? 0),
  title: (a, b) => byText(a.title, b.title),
}

function matches(book: CatalogBook, words: string[]) {
  const text = fold([book.title, ...book.authors, book.isbn ?? ''].join(' '))
  const isbn = (book.isbn ?? '').replaceAll('-', '')

  return words.every(
    (word) => text.includes(word) || (isbn && isbn.includes(word)),
  )
}

const passesState = (
  book: CatalogBook,
  state: CatalogState,
  userId?: string,
) => {
  switch (state) {
    case 'free': {
      return !book.loan
    }
    case 'lent': {
      return !!book.loan
    }
    case 'mine': {
      return !!userId && book.loan?.user?.id === userId
    }
    default: {
      return true
    }
  }
}

const passesScore = (book: CatalogBook, score: CatalogScore) =>
  score === 'any' || (book.score !== undefined && book.score >= minimum[score])

export class FindCatalogQuery {
  constructor(private readonly prisma: PrismaClient) {}

  async with(
    request: CatalogRequest,
    userId?: string,
  ): Promise<CatalogResponse> {
    const all = await this.books()
    const words = fold(request.query)
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => word.replaceAll('-', ''))
    const found = all.filter((book) => matches(book, words))

    const left = found
      .filter((book) => passesState(book, request.state, userId))
      .filter((book) => passesScore(book, request.score))

    return {
      available: all.filter((book) => !book.loan).length,
      books: [...left].sort(sorts[request.sort]).slice(0, request.shown),
      counts: {
        score: Object.fromEntries(
          catalogScores.map((score) => [
            score,
            found
              .filter((book) => passesState(book, request.state, userId))
              .filter((book) => passesScore(book, score)).length,
          ]),
        ) as Record<CatalogScore, number>,
        state: Object.fromEntries(
          catalogStates.map((state) => [
            state,
            found
              .filter((book) => passesScore(book, request.score))
              .filter((book) => passesState(book, state, userId)).length,
          ]),
        ) as Record<CatalogState, number>,
      },
      mine: all
        .filter((book) => passesState(book, 'mine', userId))
        .sort(sorts.title),
      total: left.length,
    }
  }

  private async books(): Promise<CatalogBook[]> {
    const [books, scores] = await Promise.all([
      this.prisma.book.findMany({
        include: {
          cover: { select: { updatedAt: true } },
          loan: { include: { user: true } },
        },
      }),
      this.prisma.review.groupBy({
        _avg: { score: true },
        _count: { _all: true },
        by: ['bookId'],
      }),
    ])
    const stats = new Map(scores.map((row) => [row.bookId, row]))

    return books.map((book) => {
      const row = stats.get(book.id)
      const { image, ...response } = BookResponse.fromType(book)
      const average = row?._avg.score

      return {
        ...response,
        ...(image === GENERIC_COVER ? {} : { image }),
        reviews: row?._count._all ?? 0,
        ...(average == null ? {} : { score: Math.round(average * 10) / 10 }),
      }
    })
  }
}
