import type { PrismaClient } from '@prisma/client'

const adminEmails = () =>
  (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)

export async function grantAdminRole(
  prisma: PrismaClient,
  userId: string,
): Promise<boolean> {
  const { count } = await prisma.user.updateMany({
    data: { roles: { push: 'ROLE_ADMIN' }, version: { increment: 1 } },
    where: {
      email: { in: adminEmails() },
      id: userId,
      NOT: { roles: { has: 'ROLE_ADMIN' } },
    },
  })

  return count > 0
}
