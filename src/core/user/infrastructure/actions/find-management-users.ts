'use server'

import type { ManagementUsersRequest } from '@/core/user/dto/requests/management-users.request'
import type { ManagementUsersResponse } from '@/core/user/dto/responses/management-users.response'
import { isAdmin } from '@/lib/auth/is-admin'
import { container } from '@/lib/container'

/** Only for admins: anyone else gets nothing. */
export async function findManagementUsers(
  request: ManagementUsersRequest,
): Promise<ManagementUsersResponse | undefined> {
  if (!(await isAdmin())) return undefined

  return container.findManagementUsers.with(request)
}
