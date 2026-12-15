'use server'

import type { ManagementLoansRequest } from '@/core/loan/dto/requests/management-loans.request'
import type { ManagementLoansResponse } from '@/core/loan/dto/responses/management-loans.response'
import { isAdmin } from '@/lib/auth/is-admin'
import { container } from '@/lib/container'

/** Only for admins: anyone else gets nothing. */
export async function findManagementLoans(
  request: ManagementLoansRequest,
): Promise<ManagementLoansResponse | undefined> {
  if (!(await isAdmin())) return undefined

  return container.findManagementLoans.with(request)
}
