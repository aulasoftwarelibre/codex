import type { DeepReadonly } from 'ts-essentials'

import type { ManagementUserRole } from '@/core/user/dto/requests/management-users.request'

export type ManagementUser = DeepReadonly<{
  email: string
  id: string
  image: string
  isAdmin: boolean
  isMember: boolean
  name: string
  openLoans: number
  registeredAt: Date
}>

export type ManagementUsersResponse = DeepReadonly<{
  /** How many users each filter leaves, with the search applied. */
  counts: Record<ManagementUserRole, number>
  /** Of everyone, whatever the search. */
  library: { admins: number; members: number; users: number }
  /** From 1; the last one when the request went past it. */
  page: number
  /** Users left by the filters, in every page. */
  total: number
  users: ManagementUser[]
}>

export type ManagementUserDetails = ManagementUser &
  DeepReadonly<{
    /** Its address is in ADMIN_EMAILS: it gets the role back at sign-in. */
    keepsAdminRole: boolean
  }>
