import type { Metadata } from 'next'

import { Catalog } from '@/app/books/components/catalog'
import { parseCatalogRequest } from '@/core/book/dto/requests/catalog.request'
import { findCatalog } from '@/core/book/infrastructure/actions/find-catalog'
import { me } from '@/core/user/infrastructure/actions/me'

export const metadata: Metadata = { title: 'Catálogo | Codex' }

interface PageProperties {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function Page({ searchParams }: PageProperties) {
  const request = parseCatalogRequest(await searchParams)
  const [catalog, user] = await Promise.all([findCatalog(request), me()])

  return <Catalog catalog={catalog} request={request} user={user} />
}
