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

/** Such an address gets the admin role back each time it signs in. */
export function isAdminEmail(email: string): boolean {
  return adminEmails().includes(email.trim().toLowerCase())
}

/** Such an address has no passkeys: signing in by email removes the ones it had. */
export async function removePasskeysOfAdminEmail(
  prisma: PrismaClient,
  userId: string,
): Promise<void> {
  await prisma.passkey.deleteMany({
    where: { user: { email: { in: adminEmails() } }, userId },
  })
}
