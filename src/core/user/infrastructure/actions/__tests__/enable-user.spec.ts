import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { UserResponse } from '@/core/user/dto/responses/user.response'
import { enableUser } from '@/core/user/infrastructure/actions/enable-user'
import { me } from '@/core/user/infrastructure/actions/me'
import { prisma } from '@/lib/prisma/prisma'
import { createUser } from '@/tests/examples/factories'
import { UsersExamples } from '@/tests/examples/users.examples'

vi.mock('next/cache', () => ({ updateTag: vi.fn() }))
vi.mock('@/core/user/infrastructure/actions/me', () => ({ me: vi.fn() }))

async function signedInUser(roles: string[]) {
  const user = await createUser(UsersExamples.basic())
  const email = user.email.value
  await prisma.user.update({ data: { roles }, where: { email } })
  vi.mocked(me).mockResolvedValue({ email, roles } as unknown as UserResponse)

  return email
}

async function rolesOf(email: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { email } })

  return user.roles
}

describe('enableUser', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should let admins grant and withdraw their own membership', async () => {
    const email = await signedInUser(['ROLE_USER', 'ROLE_ADMIN'])

    await enableUser(email, true)
    expect(await rolesOf(email)).toEqual([
      'ROLE_USER',
      'ROLE_ADMIN',
      'ROLE_MEMBER',
    ])

    await enableUser(email, false)
    expect(await rolesOf(email)).toEqual(['ROLE_USER', 'ROLE_ADMIN'])
  })

  it('should not let other users grant themselves membership', async () => {
    const email = await signedInUser(['ROLE_USER'])

    await enableUser(email, true)

    expect(await rolesOf(email)).toEqual(['ROLE_USER'])
  })
})
