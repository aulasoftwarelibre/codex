export const MANAGEMENT_USERS_PAGE_SIZE = 20

export const managementUserRoles = ['all', 'members', 'admins', 'none'] as const

export type ManagementUserRole = (typeof managementUserRoles)[number]

export interface ManagementUsersRequest {
  /** The id of the user whose panel is open. */
  edit?: string
  /** From 1. */
  page: number
  query: string
  role: ManagementUserRole
}

type Raw = Record<string, string | string[] | undefined>

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value

/** From the address: anything unknown falls back to the default. */
export function parseManagementUsersRequest(raw: Raw): ManagementUsersRequest {
  const page = Number(first(raw.page))
  const role = first(raw.role)
  const edit = first(raw.edit)

  return {
    ...(edit && { edit }),
    page: Number.isInteger(page) && page > 0 ? page : 1,
    query: first(raw.query)?.trim() ?? '',
    role: managementUserRoles.find((r) => r === role) ?? 'all',
  }
}
