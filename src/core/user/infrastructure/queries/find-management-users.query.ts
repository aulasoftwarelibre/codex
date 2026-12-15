import type { PrismaClient } from '@prisma/client'

import {
  MANAGEMENT_USERS_PAGE_SIZE,
  type ManagementUserRole,
  type ManagementUsersRequest,
} from '@/core/user/dto/requests/management-users.request'
import type {
  ManagementUser,
  ManagementUsersResponse,
} from '@/core/user/dto/responses/management-users.response'
import { gravatar } from '@/lib/utils/gravatar'

const fold = (text: string) =>
  text
    .normalize('NFD')
    .replaceAll(/\p{Diacritic}/gu, '')
    .toLowerCase()

const inRole: Record<ManagementUserRole, (user: ManagementUser) => boolean> = {
  admins: (user) => user.isAdmin,
  all: () => true,
  members: (user) => user.isMember,
  none: (user) => !(user.isMember || user.isAdmin),
}

/** The users for the admins: searched, filtered by role and paged. */
export class FindManagementUsersQuery {
  constructor(private readonly prisma: PrismaClient) {}

  async with(
    request: ManagementUsersRequest,
  ): Promise<ManagementUsersResponse> {
    const rows = await this.prisma.user.findMany({
      include: { _count: { select: { Loan: true } } },
    })

    const everyone: ManagementUser[] = rows
      .map((row) => ({
        email: row.email ?? '',
        id: row.id,
        image: row.image ?? gravatar(row.email),
        isAdmin: row.roles.includes('ROLE_ADMIN'),
        isMember: row.roles.includes('ROLE_MEMBER'),
        name: row.name || row.email || '',
        openLoans: row._count.Loan,
        registeredAt: row.createdAt,
      }))
      .sort(
        (a, b) =>
          fold(a.name).localeCompare(fold(b.name)) ||
          a.email.localeCompare(b.email),
      )

    const words = fold(request.query).split(/\s+/).filter(Boolean)
    const searched = everyone.filter((user) => {
      const haystack = fold(`${user.name} ${user.email}`)

      return words.every((word) => haystack.includes(word))
    })
    const found = searched.filter(inRole[request.role])

    const pages = Math.max(
      1,
      Math.ceil(found.length / MANAGEMENT_USERS_PAGE_SIZE),
    )
    const page = Math.min(request.page, pages)
    const from = (page - 1) * MANAGEMENT_USERS_PAGE_SIZE
    const count = (role: ManagementUserRole) =>
      searched.filter(inRole[role]).length

    return {
      counts: {
        admins: count('admins'),
        all: count('all'),
        members: count('members'),
        none: count('none'),
      },
      library: {
        admins: everyone.filter(inRole.admins).length,
        members: everyone.filter(inRole.members).length,
        users: everyone.length,
      },
      page,
      total: found.length,
      users: found.slice(from, from + MANAGEMENT_USERS_PAGE_SIZE),
    }
  }
}
