import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ManagementUsers } from '@/app/admin/users/components/management-users'
import { parseManagementUsersRequest } from '@/core/user/dto/requests/management-users.request'
import { findManagementUser } from '@/core/user/infrastructure/actions/find-management-user'
import { findManagementUsers } from '@/core/user/infrastructure/actions/find-management-users'

export const metadata: Metadata = { title: 'Gestión de usuarios | Codex' }

interface PageProperties {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function Page({ searchParams }: PageProperties) {
  const request = parseManagementUsersRequest(await searchParams)
  const [data, editing] = await Promise.all([
    findManagementUsers(request),
    request.edit && request.edit !== 'new'
      ? findManagementUser(request.edit)
      : undefined,
  ])

  if (!data) notFound()

  return <ManagementUsers data={data} editing={editing} request={request} />
}
