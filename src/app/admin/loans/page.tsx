import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ManagementLoans } from '@/app/admin/loans/components/management-loans'
import { parseManagementLoansRequest } from '@/core/loan/dto/requests/management-loans.request'
import { findManagementLoans } from '@/core/loan/infrastructure/actions/find-management-loans'
import {
  findLendableBook,
  findLendableMembers,
} from '@/core/loan/infrastructure/actions/lend-book'

export const metadata: Metadata = { title: 'Gestión de préstamos | Codex' }

interface PageProperties {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

async function panelOf(book?: string) {
  const [members, chosen] = await Promise.all([
    findLendableMembers(),
    book ? findLendableBook(book) : undefined,
  ])

  return { book: chosen, members }
}

export default async function Page({ searchParams }: PageProperties) {
  const request = parseManagementLoansRequest(await searchParams)
  const [data, panel] = await Promise.all([
    findManagementLoans(request),
    request.panel ? panelOf(request.book) : undefined,
  ])

  if (!data) notFound()

  return <ManagementLoans data={data} panel={panel} request={request} />
}
