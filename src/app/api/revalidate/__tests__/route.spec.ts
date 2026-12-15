// @vitest-environment node
import { revalidateTag } from 'next/cache'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { POST } from '@/app/api/revalidate/route'

vi.mock('next/cache', () => ({ revalidateTag: vi.fn() }))

describe('POST /api/revalidate', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.clearAllMocks()
  })

  it.each(['development', 'test'])(
    'should clear the cache in %s',
    async (env) => {
      vi.stubEnv('NODE_ENV', env)

      expect((await POST()).status).toBe(200)
      expect(revalidateTag).toHaveBeenCalled()
    },
  )

  it('should not exist in production', async () => {
    vi.stubEnv('NODE_ENV', 'production')

    expect((await POST()).status).toBe(404)
    expect(revalidateTag).not.toHaveBeenCalled()
  })
})
