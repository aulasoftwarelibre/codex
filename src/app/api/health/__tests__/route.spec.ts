// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'

import { GET } from '@/app/api/health/route'
import { prisma } from '@/lib/prisma/prisma'

describe('GET /api/health', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('should answer ok when the database does', async () => {
    const response = await GET()

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ status: 'ok' })
  })

  it('should reveal nothing when the database fails', async () => {
    vi.spyOn(prisma, '$queryRaw').mockRejectedValue(
      new Error('password authentication failed for user "codex"'),
    )
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})

    const response = await GET()

    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({ status: 'error' })
    expect(log).toHaveBeenCalled()
  })

  it('should not wait for a database that never answers', async () => {
    vi.useFakeTimers()
    vi.spyOn(prisma, '$queryRaw').mockReturnValue(
      new Promise(() => {}) as never,
    )
    vi.spyOn(console, 'error').mockImplementation(() => {})

    const response = GET()
    await vi.advanceTimersByTimeAsync(3000)

    expect((await response).status).toBe(503)
  })
})
