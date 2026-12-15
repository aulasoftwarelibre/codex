import { randomInt } from 'node:crypto'

import { prisma } from '@/lib/prisma/prisma'

const DIGITS = 8
const MAX_FAILURES = 5
const FAILURE_WINDOW_MS = 15 * 60 * 1000

export function generateAppCode(): string {
  return String(randomInt(0, 10 ** DIGITS)).padStart(DIGITS, '0')
}

/** What was typed, without spaces, or nothing if it cannot be a code. */
export function readAppCode(typed: string): string | undefined {
  const code = typed.replace(/[\s-]/g, '')

  return new RegExp(`^\\d{${DIGITS}}$`).test(code) ? code : undefined
}

const failuresOf = (client: string) => `app-code-failure:${client}`

export async function isBlocked(client: string): Promise<boolean> {
  const failures = await prisma.verification.count({
    where: { expiresAt: { gt: new Date() }, identifier: failuresOf(client) },
  })

  return failures >= MAX_FAILURES
}

export async function recordFailure(client: string): Promise<void> {
  const identifier = failuresOf(client)

  await prisma.verification.deleteMany({
    where: { expiresAt: { lte: new Date() }, identifier },
  })
  await prisma.verification.create({
    data: {
      expiresAt: new Date(Date.now() + FAILURE_WINDOW_MS),
      id: crypto.randomUUID(),
      identifier,
      value: '1',
    },
  })
}

/** Where the attempt comes from, as the proxy in front of Codex tells. */
export function clientOf(headers: Headers): string {
  return (
    // The client writes the first entries; the proxy appends the last one
    headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() ||
    headers.get('x-real-ip') ||
    'unknown'
  )
}
