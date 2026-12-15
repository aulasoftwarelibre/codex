import {
  MANAGEMENT_BOOKS_PAGE_SIZE,
  type ManagementBooksRequest,
} from '@/core/book/dto/requests/management-books.request'
import type { ManagementBooksResponse } from '@/core/book/dto/responses/management-books.response'
import type { FindCatalogQuery } from '@/core/book/infrastructure/queries/find-catalog.query'

/** The books for the admins: the catalog's search, paged. */
export class FindManagementBooksQuery {
  constructor(private readonly catalog: FindCatalogQuery) {}

  async with(
    request: ManagementBooksRequest,
  ): Promise<ManagementBooksResponse> {
    const everything = {
      score: 'any',
      shown: Number.MAX_SAFE_INTEGER,
      sort: 'title',
    } as const
    const [found, library] = await Promise.all([
      this.catalog.withWithdrawn({ ...everything, ...request }),
      this.catalog.withWithdrawn({ ...everything, query: '', state: 'all' }),
    ])

    const pages = Math.max(
      1,
      Math.ceil(found.total / MANAGEMENT_BOOKS_PAGE_SIZE),
    )
    const page = Math.min(request.page, pages)
    const from = (page - 1) * MANAGEMENT_BOOKS_PAGE_SIZE

    return {
      books: found.books.slice(from, from + MANAGEMENT_BOOKS_PAGE_SIZE),
      counts: {
        all: found.counts.state.all,
        free: found.counts.state.free,
        lent: found.counts.state.lent,
        withdrawn: found.counts.state.withdrawn,
      },
      library: {
        books: library.counts.state.all,
        lent: library.counts.state.lent,
        withdrawn: library.counts.state.withdrawn,
      },
      page,
      total: found.total,
    }
  }
}
