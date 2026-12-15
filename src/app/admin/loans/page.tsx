import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ManagementLoans } from '@/app/admin/loans/components/management-loans'
import { parseManagementLoansRequest } from '@/core/loan/dto/requests/management-loans.request'
import { findManagementLoans } from '@/core/loan/infrastructure/actions/find-management-loans'

export const metadata: Metadata = { title: 'Gestión de préstamos | Codex' }

interface PageProperties {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function Page({ searchParams }: PageProperties) {
  const request = parseManagementLoansRequest(await searchParams)
  const data = await findManagementLoans(request)

  if (!data) notFound()

  return <ManagementLoans data={data} request={request} />
}
