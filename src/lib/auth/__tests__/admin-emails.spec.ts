import { afterEach, describe, expect, it, vi } from 'vitest'

import { grantAdminRole } from '@/lib/auth/admin-emails'
import { prisma } from '@/lib/prisma/prisma'
import { createUser } from '@/tests/examples/factories'
import { UsersExamples } from '@/tests/examples/users.examples'

const rolesOf = async (id: string) =>
  (await prisma.user.findUniqueOrThrow({ where: { id } })).roles

describe('grantAdminRole', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('should grant the admin role once to a listed email', async () => {
    vi.stubEnv('ADMIN_EMAILS', 'other@example.com, Member@example.com')
    const { id } = await createUser(UsersExamples.member())

    expect(await grantAdminRole(prisma, id.value)).toBe(true)
    expect(await grantAdminRole(prisma, id.value)).toBe(false)
    expect(await rolesOf(id.value)).toEqual([
      'ROLE_USER',
      'ROLE_MEMBER',
      'ROLE_ADMIN',
    ])
  })

  it.each(['', 'other@example.com'])(
    'should not grant it when ADMIN_EMAILS is "%s"',
    async (emails) => {
      vi.stubEnv('ADMIN_EMAILS', emails)
      const { id } = await createUser(UsersExamples.basic())

      expect(await grantAdminRole(prisma, id.value)).toBe(false)
      expect(await rolesOf(id.value)).toEqual(['ROLE_USER'])
    },
  )
})
