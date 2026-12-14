import { setTimeout } from 'node:timers/promises'

import { prisma } from '@/lib/prisma/prisma'

const DATABASE_TIMEOUT = 2000

export const dynamic = 'force-dynamic'

async function checkDatabase(): Promise<void> {
  const controller = new AbortController()

  try {
    await Promise.race([
      prisma.$queryRaw`SELECT 1`,
      setTimeout(DATABASE_TIMEOUT, undefined, {
        signal: controller.signal,
      }).then(() => {
        throw new Error('timeout')
      }),
    ])
  } finally {
    controller.abort()
  }
}

export async function GET(): Promise<Response> {
  try {
    await checkDatabase()

    return Response.json({ status: 'ok' })
  } catch (error) {
    console.error(`Health check failed: ${(error as Error).message}`)

    return Response.json({ status: 'error' }, { status: 503 })
  }
}
