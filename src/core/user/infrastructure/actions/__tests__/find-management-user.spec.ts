import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { UserResponse } from '@/core/user/dto/responses/user.response'
import { findManagementUser } from '@/core/user/infrastructure/actions/find-management-user'
import { me } from '@/core/user/infrastructure/actions/me'
import { prisma } from '@/lib/prisma/prisma'

vi.mock('server-only', () => ({}))
vi.mock('@/core/user/infrastructure/actions/me', () => ({ me: vi.fn() }))

const signInAs = (roles: string[] | undefined) =>
  vi
    .mocked(me)
    .mockResolvedValue(
      roles ? ({ id: 'me', roles } as unknown as UserResponse) : undefined,
    )

async function ana() {
  await prisma.user.create({
    data: {
      createdAt: new Date('2025-09-12T10:00:00Z'),
      email: 'ana@example.org',
      id: 'ana',
      name: 'Ana',
      roles: ['ROLE_USER', 'ROLE_MEMBER', 'ROLE_ADMIN'],
    },
  })
  await prisma.book.create({
    data: { authors: ['A'], id: 'lent', state: 'LOANED', title: 'Lent' },
  })
  await prisma.loan.create({ data: { bookId: 'lent', userId: 'ana' } })
}

describe('findManagementUser', () => {
  beforeEach(() => signInAs(['ROLE_USER', 'ROLE_ADMIN']))
  afterEach(() => vi.unstubAllEnvs())

  it('gives an admin the user to edit, with roles and open loans', async () => {
    await ana()

    expect(await findManagementUser('ana')).toMatchObject({
      email: 'ana@example.org',
      id: 'ana',
      isAdmin: true,
      isMember: true,
      keepsAdminRole: false,
      name: 'Ana',
      openLoans: 1,
      registeredAt: new Date('2025-09-12T10:00:00Z'),
    })
  })

  it('says when the address is in ADMIN_EMAILS', async () => {
    vi.stubEnv('ADMIN_EMAILS', 'ANA@example.org')
    await ana()

    expect((await findManagementUser('ana'))?.keepsAdminRole).toBe(true)
  })

  it('gives nothing for a user that does not exist', async () => {
    expect(await findManagementUser('nobody')).toBeUndefined()
  })

  it.each([
    ['a visitor', undefined],
    ['a user', ['ROLE_USER']],
    ['a member', ['ROLE_USER', 'ROLE_MEMBER']],
  ])('gives nothing to %s', async (_who, roles) => {
    await ana()
    signInAs(roles)

    expect(await findManagementUser('ana')).toBeUndefined()
  })
})
