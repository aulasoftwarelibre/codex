import type { Prisma } from '@prisma/client'

const ADMINS_LOCK = 734_221

/** Inside a transaction: whatever changes who is an admin waits for the others. */
export async function lockAdmins(transaction: Prisma.TransactionClient) {
  await transaction.$executeRaw`SELECT pg_advisory_xact_lock(${ADMINS_LOCK})`
}
