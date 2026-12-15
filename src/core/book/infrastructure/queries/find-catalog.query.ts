import { Prisma, type PrismaClient } from '@prisma/client'

import type {
  CatalogRequest,
  CatalogScore,
  CatalogSort,
  CatalogState,
} from '@/core/book/dto/requests/catalog.request'
import type { ManagementBookState } from '@/core/book/dto/requests/management-books.request'
import { BookResponse } from '@/core/book/dto/responses/book.response'
import type {
  CatalogBook,
  CatalogResponse,
} from '@/core/book/dto/responses/catalog.response'
import type { BookType } from '@/core/book/infrastructure/persistence/book.type'

const ACCENTED = 'áàâäãåéèêëíìîïóòôöõúùûüñçýÿÁÀÂÄÃÅÉÈÊËÍÌÎÏÓÒÔÖÕÚÙÛÜÑÇÝ'
const PLAIN = 'aaaaaaeeeeiiiiooooouuuuncyyaaaaaaeeeeiiiiooooouuuuncy'

const fold = (text: Prisma.Sql) =>
  Prisma.sql`lower(translate(${text}, ${ACCENTED}, ${PLAIN}))`

const minimum: Record<CatalogScore, number> = { '4': 4, '4.5': 4.5, any: 0 }

const orders: Record<CatalogSort, Prisma.Sql> = {
  author: Prisma.sql`${fold(Prisma.sql`coalesce(authors[1], '')`)}, ${fold(Prisma.sql`title`)}`,
  reviews: Prisma.sql`reviews DESC, ${fold(Prisma.sql`title`)}`,
  score: Prisma.sql`score DESC NULLS LAST, ${fold(Prisma.sql`title`)}`,
  title: Prisma.sql`${fold(Prisma.sql`title`)}, title`,
}

type State = CatalogState | ManagementBookState

const inState = (state: State, userId?: string) => {
  switch (state) {
    case 'free': {
      return Prisma.sql`NOT withdrawn AND "loanId" IS NULL`
    }
    case 'withdrawn': {
      return Prisma.sql`withdrawn`
    }
    case 'lent': {
      return Prisma.sql`"loanId" IS NOT NULL`
    }
    case 'mine': {
      return Prisma.sql`"borrowerId" = ${userId ?? null}`
    }
    default: {
      return Prisma.sql`TRUE`
    }
  }
}

const inScore = (score: CatalogScore) =>
  score === 'any' ? Prisma.sql`TRUE` : Prisma.sql`score >= ${minimum[score]}`

interface Row {
  authors: string[]
  borrowerEmail: string | null
  borrowerId: string | null
  borrowerImage: string | null
  borrowerName: string | null
  /** Milliseconds since the epoch. */
  coverUpdatedAt: number | null
  id: string
  isbn: string | null
  loanId: string | null
  loanStartsAt: string | null
  reviews: number
  score: number | null
  title: string
  /** Milliseconds since the epoch. */
  withdrawnAt: number | null
  withdrawnNote: string | null
  withdrawnReason: string | null
}

interface Result {
  available: number
  books: Row[] | null
  counts: {
    score: Record<CatalogScore, number>
    state: Record<State, number>
  }
  mine: Row[] | null
  total: number
}

function toBook(row: Row): CatalogBook {
  const { image, ...book } = BookResponse.fromType({
    authors: row.authors,
    cover: row.coverUpdatedAt
      ? { updatedAt: new Date(row.coverUpdatedAt) }
      : null,
    id: row.id,
    isbn: row.isbn,
    loan: row.loanId
      ? {
          id: row.loanId,
          startsAt: new Date(row.loanStartsAt as string),
          user: {
            email: row.borrowerEmail,
            id: row.borrowerId,
            image: row.borrowerImage,
            name: row.borrowerName,
          },
        }
      : null,
    title: row.title,
    withdrawnAt: row.withdrawnAt === null ? null : new Date(row.withdrawnAt),
    withdrawnNote: row.withdrawnNote,
    withdrawnReason: row.withdrawnReason,
  } as BookType)

  return {
    ...book,
    ...(row.coverUpdatedAt ? { image } : {}),
    reviews: row.reviews,
    ...(row.score === null ? {} : { score: row.score }),
  }
}

type WithWithdrawn = Omit<CatalogResponse, 'counts'> & {
  counts: Result['counts']
}

/** Filters, sorts, pages and counts the catalog in a single statement. */
export class FindCatalogQuery {
  constructor(private readonly prisma: PrismaClient) {}

  /** The catalog: withdrawn books are not in it. */
  async with(
    request: CatalogRequest,
    userId?: string,
  ): Promise<CatalogResponse> {
    const { counts, ...result } = await this.run(request, false, userId)
    const { withdrawn: _withdrawn, ...state } = counts.state

    return { ...result, counts: { score: counts.score, state } }
  }

  /** Every book, withdrawn ones included, for the admins. */
  async withWithdrawn(
    request: Omit<CatalogRequest, 'state'> & { state: State },
  ): Promise<WithWithdrawn> {
    return this.run(request, true)
  }

  private async run(
    request: Omit<CatalogRequest, 'state'> & { state: State },
    withWithdrawn: boolean,
    userId?: string,
  ): Promise<WithWithdrawn> {
    const words = request.query.split(/\s+/).filter(Boolean)
    const state = inState(request.state, userId)
    const score = inScore(request.score)

    const [result] = await this.prisma.$queryRaw<[Result]>`
      WITH library AS (
        SELECT
          b.id,
          b.title,
          b.authors,
          b.isbn,
          (extract(epoch FROM c."updatedAt") * 1000)::float8 AS "coverUpdatedAt",
          l.id AS "loanId",
          l."startsAt" AS "loanStartsAt",
          u.id AS "borrowerId",
          u.name AS "borrowerName",
          u.email AS "borrowerEmail",
          u.image AS "borrowerImage",
          coalesce(r.reviews, 0)::int AS reviews,
          round(r.average, 1)::float8 AS score,
          ${fold(Prisma.sql`concat_ws(' ', b.title, array_to_string(b.authors, ' '), b.isbn)`)} AS haystack,
          lower(replace(coalesce(b.isbn, ''), '-', '')) AS digits,
          b.state = 'WITHDRAWN' AS withdrawn,
          (extract(epoch FROM b."withdrawnAt") * 1000)::float8 AS "withdrawnAt",
          b."withdrawnNote",
          b."withdrawnReason"::text AS "withdrawnReason"
        FROM "Book" b
        LEFT JOIN "BookCover" c ON c."bookId" = b.id
        LEFT JOIN "Loan" l ON l."bookId" = b.id
        LEFT JOIN "User" u ON u.id = l."userId"
        LEFT JOIN (
          SELECT "bookId", count(*) AS reviews, avg(score) AS average
          FROM "Review"
          GROUP BY "bookId"
        ) r ON r."bookId" = b.id
        WHERE ${withWithdrawn} OR b.state <> 'WITHDRAWN'
      ),
      found AS (
        SELECT * FROM library
        WHERE NOT EXISTS (
          SELECT 1 FROM unnest(${words}::text[]) AS word
          WHERE strpos(haystack, ${fold(Prisma.sql`word`)}) = 0
            AND (replace(word, '-', '') = '' OR strpos(digits, lower(replace(word, '-', ''))) = 0)
        )
      ),
      filtered AS (
        SELECT * FROM found WHERE ${state} AND ${score}
      ),
      page AS (
        SELECT *, row_number() OVER (ORDER BY ${orders[request.sort]}, id) AS position
        FROM filtered
        ORDER BY position
        LIMIT ${request.shown}::bigint
      ),
      mine AS (
        SELECT *, row_number() OVER (ORDER BY ${orders.title}, id) AS position
        FROM library
        WHERE "borrowerId" = ${userId ?? null}
      )
      SELECT
        (SELECT count(*)::int FROM library WHERE ${inState('free')}) AS available,
        (SELECT json_agg(page ORDER BY position) FROM page) AS books,
        (SELECT json_agg(mine ORDER BY position) FROM mine) AS mine,
        (SELECT count(*)::int FROM filtered) AS total,
        json_build_object(
          'state', (
            SELECT json_build_object(
              'all', count(*),
              'free', count(*) FILTER (WHERE ${inState('free')}),
              'lent', count(*) FILTER (WHERE ${inState('lent')}),
              'mine', count(*) FILTER (WHERE ${inState('mine', userId)}),
              'withdrawn', count(*) FILTER (WHERE ${inState('withdrawn')})
            )
            FROM found WHERE ${score}
          ),
          'score', (
            SELECT json_build_object(
              'any', count(*),
              '4', count(*) FILTER (WHERE ${inScore('4')}),
              '4.5', count(*) FILTER (WHERE ${inScore('4.5')})
            )
            FROM found WHERE ${state}
          )
        ) AS counts
    `

    return {
      available: result.available,
      books: (result.books ?? []).map(toBook),
      counts: result.counts,
      mine: (result.mine ?? []).map(toBook),
      total: result.total,
    }
  }
}
