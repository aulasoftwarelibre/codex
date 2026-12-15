import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import {
  ManagementBooks,
  type ManagementBooksPanel,
} from '@/app/admin/books/components/management-books'
import { parseManagementBooksRequest } from '@/core/book/dto/requests/management-books.request'
import { findBook } from '@/core/book/infrastructure/actions/find-book'
import { findManagementBooks } from '@/core/book/infrastructure/actions/find-management-books'

export const metadata: Metadata = { title: 'Gestión de libros | Codex' }

interface PageProperties {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

async function panelOf(
  panel?: string,
): Promise<ManagementBooksPanel | undefined> {
  if (!panel) return undefined
  if (panel === 'new') return 'new'

  return findBook(panel)
}

export default async function Page({ searchParams }: PageProperties) {
  const request = parseManagementBooksRequest(await searchParams)
  const [data, panel] = await Promise.all([
    findManagementBooks(request),
    panelOf(request.panel),
  ])

  if (!data) notFound()

  return <ManagementBooks data={data} panel={panel} request={request} />
}
