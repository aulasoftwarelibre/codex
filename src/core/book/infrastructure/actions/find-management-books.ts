'use server'

import type { ManagementBooksRequest } from '@/core/book/dto/requests/management-books.request'
import type { ManagementBooksResponse } from '@/core/book/dto/responses/management-books.response'
import { isAdmin } from '@/lib/auth/is-admin'
import { container } from '@/lib/container'

/** Only for admins: anyone else gets nothing. */
export async function findManagementBooks(
  request: ManagementBooksRequest,
): Promise<ManagementBooksResponse | undefined> {
  if (!(await isAdmin())) return undefined

  return container.findManagementBooks.with(request)
}
