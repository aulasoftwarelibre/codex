import type { PrismaClient } from '@prisma/client'

/** better-auth does not record when a passkey signs in: this does. */
export async function markPasskeyUsed(
  prisma: PrismaClient,
  credentialID: string,
): Promise<void> {
  await prisma.passkey.updateMany({
    data: { lastUsedAt: new Date() },
    where: { credentialID },
  })
}
