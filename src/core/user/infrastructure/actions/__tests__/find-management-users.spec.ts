import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  type ManagementUsersRequest,
  parseManagementUsersRequest,
} from '@/core/user/dto/requests/management-users.request'
import type { UserResponse } from '@/core/user/dto/responses/user.response'
import { enableUser } from '@/core/user/infrastructure/actions/enable-user'
import { findManagementUsers } from '@/core/user/infrastructure/actions/find-management-users'
import { me } from '@/core/user/infrastructure/actions/me'
import { prisma } from '@/lib/prisma/prisma'

vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => ({ updateTag: vi.fn() }))
vi.mock('@/core/user/infrastructure/actions/me', () => ({ me: vi.fn() }))

const request = (
  patch: Partial<ManagementUsersRequest> = {},
): ManagementUsersRequest => ({ ...parseManagementUsersRequest({}), ...patch })

let counter = 0

async function user(
  name: string | null,
  extra: { email?: string; roles?: string[]; createdAt?: Date } = {},
) {
  counter += 1

  return prisma.user.create({
    data: {
      createdAt: extra.createdAt,
      email: extra.email ?? `person${counter}@example.org`,
      id: `user-${counter}`,
      name,
      roles: extra.roles ?? ['ROLE_USER'],
    },
  })
}

async function lend(userId: string) {
  counter += 1
  const book = await prisma.book.create({
    data: {
      authors: ['Jane Doe'],
      id: `book-${counter}`,
      state: 'LOANED',
      title: `Book ${counter}`,
    },
  })
  await prisma.loan.create({ data: { bookId: book.id, userId } })
}

const signInAs = (roles: string[]) =>
  vi
    .mocked(me)
    .mockResolvedValue({ id: 'me', roles } as unknown as UserResponse)

const names = async (patch?: Partial<ManagementUsersRequest>) =>
  (await findManagementUsers(request(patch)))?.users.map((u) => u.name)

const MEMBER = ['ROLE_USER', 'ROLE_MEMBER']
const ADMIN = ['ROLE_USER', 'ROLE_ADMIN']

describe('findManagementUsers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    signInAs(ADMIN)
  })

  describe('permissions', () => {
    it.each([
      ['a visitor', undefined],
      ['a user', ['ROLE_USER']],
      ['a member', MEMBER],
    ])('gives nothing to %s', async (_who, roles) => {
      await user('Secret')
      if (roles) signInAs(roles)
      else vi.mocked(me).mockResolvedValue(undefined)

      expect(await findManagementUsers(request())).toBeUndefined()
    })

    it('does not let a member grant membership', async () => {
      const other = await user('Other', { email: 'other@example.org' })
      signInAs(MEMBER)

      await enableUser('other@example.org', true)

      const stored = await prisma.user.findUniqueOrThrow({
        where: { id: other.id },
      })
      expect(stored.roles).toEqual(['ROLE_USER'])
    })
  })

  it('gives each user with roles, open loans and registration date', async () => {
    const registered = new Date('2025-09-12T10:00:00Z')
    const member = await user('Marta Cabello', {
      createdAt: registered,
      roles: [...MEMBER, 'ROLE_ADMIN'],
    })
    await lend(member.id)
    await lend(member.id)

    const result = await findManagementUsers(request())

    expect(result?.users[0]).toMatchObject({
      email: member.email,
      isAdmin: true,
      isMember: true,
      name: 'Marta Cabello',
      openLoans: 2,
      registeredAt: registered,
    })
  })

  it('shows a user without a name by their email', async () => {
    await user(null, { email: 'nameless@example.org' })

    const result = await findManagementUsers(request())

    expect(result?.users[0]?.name).toBe('nameless@example.org')
  })

  describe('search and filters', () => {
    it('searches name or email, ignoring accents and capitals', async () => {
      await user('Álvaro Pineda', { email: 'alvaro.p@example.org' })
      await user('Lucía Romero', { email: 'lromero@club.example' })

      expect(await names({ query: 'ALVARO' })).toEqual(['Álvaro Pineda'])
      expect(await names({ query: 'lucia' })).toEqual(['Lucía Romero'])
      expect(await names({ query: 'CLUB.example' })).toEqual(['Lucía Romero'])
      expect(await names({ query: 'pineda alvaro' })).toEqual(['Álvaro Pineda'])
    })

    it('filters members, admins and users with neither, with counts', async () => {
      await user('Member', { roles: MEMBER })
      await user('Admin', { roles: ADMIN })
      await user('Both', { roles: [...MEMBER, 'ROLE_ADMIN'] })
      await user('Nobody')

      expect(await names({ role: 'members' })).toEqual(['Both', 'Member'])
      expect(await names({ role: 'admins' })).toEqual(['Admin', 'Both'])
      expect(await names({ role: 'none' })).toEqual(['Nobody'])
      const result = await findManagementUsers(request())
      expect(result?.counts).toEqual({ admins: 2, all: 4, members: 2, none: 1 })
    })

    it('counts with the search, and the library without it', async () => {
      await user('Ana One', { roles: MEMBER })
      await user('Ana Two')
      await user('Other', { roles: ADMIN })

      const result = await findManagementUsers(request({ query: 'ana' }))

      expect(result?.counts).toEqual({ admins: 0, all: 2, members: 1, none: 1 })
      expect(result?.library).toEqual({ admins: 1, members: 1, users: 3 })
    })
  })

  describe('pages', () => {
    beforeEach(async () => {
      for (let n = 10; n < 35; n++) await user(`Person ${n}`)
    })

    it('gives 20 users a page, in order of name', async () => {
      const first = await findManagementUsers(request())
      const second = await findManagementUsers(request({ page: 2 }))

      expect(first?.users).toHaveLength(20)
      expect(first?.users[0]?.name).toBe('Person 10')
      expect(first?.total).toBe(25)
      expect(second?.users.map((u) => u.name)).toEqual([
        'Person 30',
        'Person 31',
        'Person 32',
        'Person 33',
        'Person 34',
      ])
    })

    it('gives the last page to a request that goes past it', async () => {
      const result = await findManagementUsers(request({ page: 9 }))

      expect(result?.page).toBe(2)
      expect(result?.users).toHaveLength(5)
    })
  })

  describe('membership', () => {
    it('can be granted and withdrawn from the list by an admin', async () => {
      await user('Someone', { email: 'someone@example.org' })

      await enableUser('someone@example.org', true)
      expect((await findManagementUsers(request()))?.users[0]?.isMember).toBe(
        true,
      )

      await enableUser('someone@example.org', false)
      expect((await findManagementUsers(request()))?.users[0]?.isMember).toBe(
        false,
      )
    })

    it('can be withdrawn with books on loan, and they stay the borrower', async () => {
      const borrower = await user('Borrower', {
        email: 'borrower@example.org',
        roles: MEMBER,
      })
      await lend(borrower.id)

      await enableUser('borrower@example.org', false)

      const loan = await prisma.loan.findFirstOrThrow({
        where: { userId: borrower.id },
      })
      expect(loan.userId).toBe(borrower.id)
      const result = await findManagementUsers(request())
      expect(result?.users[0]).toMatchObject({
        isMember: false,
        openLoans: 1,
      })
    })
  })
})

describe('parseManagementUsersRequest', () => {
  it('falls back to the defaults for what it does not know', () => {
    expect(parseManagementUsersRequest({ page: '0', role: 'boss' })).toEqual({
      page: 1,
      query: '',
      role: 'all',
    })
  })

  it('reads the address', () => {
    expect(
      parseManagementUsersRequest({
        page: '3',
        query: ' ana ',
        role: 'admins',
      }),
    ).toEqual({ page: 3, query: 'ana', role: 'admins' })
  })
})
