import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ManagementBooks } from '@/app/admin/books/components/management-books'
import { parseManagementBooksRequest } from '@/core/book/dto/requests/management-books.request'
import { findManagementBooks } from '@/core/book/infrastructure/actions/find-management-books'

export const metadata: Metadata = { title: 'Gestión de libros | Codex' }

interface PageProperties {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function Page({ searchParams }: PageProperties) {
  const request = parseManagementBooksRequest(await searchParams)
  const data = await findManagementBooks(request)

  if (!data) notFound()

  return <ManagementBooks data={data} request={request} />
}
