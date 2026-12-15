'use server'

import type { CatalogRequest } from '@/core/book/dto/requests/catalog.request'
import {
  type CatalogBook,
  CatalogResponse,
} from '@/core/book/dto/responses/catalog.response'
import { me } from '@/core/user/infrastructure/actions/me'
import { container } from '@/lib/container'

export async function findCatalog(
  request: CatalogRequest,
): Promise<CatalogResponse> {
  const user = await me()

  const catalog = await container.findCatalog.with(request, user?.id)

  if (user) return catalog

  const hide = (books: readonly CatalogBook[]) =>
    books.map(CatalogResponse.withoutBorrower)

  return { ...catalog, books: hide(catalog.books), mine: [] }
}
