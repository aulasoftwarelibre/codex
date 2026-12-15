'use server'

import type { ManagementUserDetails } from '@/core/user/dto/responses/management-users.response'
import { isAdmin } from '@/lib/auth/is-admin'
import { container } from '@/lib/container'

/** Only for admins: anyone else gets nothing. */
export async function findManagementUser(
  id: string,
): Promise<ManagementUserDetails | undefined> {
  if (!(await isAdmin())) return undefined

  return container.findManagementUsers.one(id)
}
