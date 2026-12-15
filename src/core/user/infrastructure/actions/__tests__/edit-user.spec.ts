// @vitest-environment node
import { updateTag } from 'next/cache'
import { Client } from 'pg'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { UserResponse } from '@/core/user/dto/responses/user.response'
import {
  type EditUserForm,
  editUser,
} from '@/core/user/infrastructure/actions/edit-user'
import { me } from '@/core/user/infrastructure/actions/me'
import { auth } from '@/lib/auth/auth'
import { prisma } from '@/lib/prisma/prisma'
import { gravatar } from '@/lib/utils/gravatar'
import { FormResponse, fieldError } from '@/lib/zod/form-response'

vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => ({ revalidateTag: vi.fn(), updateTag: vi.fn() }))
vi.mock('@/core/user/infrastructure/actions/me', () => ({ me: vi.fn() }))

const BASE_URL = 'http://localhost:3000'
const MEMBER = ['ROLE_USER', 'ROLE_MEMBER']
const ADMIN = ['ROLE_USER', 'ROLE_ADMIN']

let counter = 0

async function user(roles: string[] = ['ROLE_USER'], email?: string) {
  counter += 1

  return prisma.user.create({
    data: {
      email: email ?? `person${counter}@example.org`,
      id: `user-${counter}`,
      name: `Person ${counter}`,
      roles,
    },
  })
}

const signInAs = (roles: string[] | undefined) =>
  vi.mocked(me).mockResolvedValue(
    roles
      ? ({
          email: 'me@example.org',
          id: 'me',
          roles,
        } as unknown as UserResponse)
      : undefined,
  )

const initial = FormResponse.initialState<EditUserForm>({
  email: '',
  id: '',
  isAdmin: false,
  isMember: false,
  name: '',
})

function form(fields: {
  email: string
  id: string
  isAdmin?: boolean
  isMember?: boolean
  name: string
}) {
  const data = new FormData()
  data.set('id', fields.id)
  data.set('name', fields.name)
  data.set('email', fields.email)
  if (fields.isMember) data.set('isMember', 'on')
  if (fields.isAdmin) data.set('isAdmin', 'on')

  return data
}

const stored = (id: string) => prisma.user.findUniqueOrThrow({ where: { id } })

/** A real sign-in through the emailed link: the cookie of its session. */
async function signIn(email: string): Promise<string> {
  const mailer = vi.fn(async (_url: string, _init: RequestInit) =>
    Response.json({ success: true }),
  )
  vi.stubGlobal('fetch', mailer)
  await auth.handler(
    new Request(`${BASE_URL}/api/auth/sign-in/magic-link`, {
      body: JSON.stringify({ callbackURL: '/', email }),
      headers: { 'Content-Type': 'application/json', origin: BASE_URL },
      method: 'POST',
    }),
  )
  const { url } = JSON.parse(mailer.mock.calls[0]?.[1].body as string)
  const response = await auth.handler(new Request(url))
  vi.unstubAllGlobals()

  return response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(';')[0])
    .join('; ')
}

const sessionOf = (cookie: string) =>
  auth.api.getSession({ headers: new Headers({ cookie }) })

describe('editUser', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubEnv('MAILER_URL', `${BASE_URL}/api/mailer/`)
    vi.stubEnv('ADMIN_EMAILS', '')
    signInAs(ADMIN)
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('saves the name, the email and the roles', async () => {
    await user(ADMIN)
    const target = await user()

    const response = await editUser(
      initial,
      form({
        email: 'new.address@example.org',
        id: target.id,
        isAdmin: true,
        isMember: true,
        name: 'Nuevo Nombre',
      }),
    )

    expect(response.success).toBe(true)
    const saved = await stored(target.id)
    expect(saved.name).toBe('Nuevo Nombre')
    expect(saved.email).toBe('new.address@example.org')
    expect(saved.roles).toEqual(
      expect.arrayContaining(['ROLE_USER', 'ROLE_MEMBER', 'ROLE_ADMIN']),
    )
    expect(saved.roles).toHaveLength(3)
  })

  it('refreshes the books, which show the borrower', async () => {
    await user(ADMIN)
    const target = await user()

    await editUser(
      initial,
      form({ email: target.email as string, id: target.id, name: 'Renamed' }),
    )

    expect(updateTag).toHaveBeenCalledWith('books')
  })

  it('withdraws both roles, leaving the user without a role', async () => {
    await user(ADMIN)
    const target = await user(['ROLE_USER', 'ROLE_MEMBER', 'ROLE_ADMIN'])

    await editUser(
      initial,
      form({ email: target.email ?? '', id: target.id, name: 'Sin Rol' }),
    )

    expect((await stored(target.id)).roles).toEqual(['ROLE_USER'])
  })

  it('keeps the borrower of a loan when the membership goes', async () => {
    const target = await user(MEMBER)
    await prisma.book.create({
      data: { authors: ['A'], id: 'lent', state: 'LOANED', title: 'Lent' },
    })
    await prisma.loan.create({ data: { bookId: 'lent', userId: target.id } })

    const response = await editUser(
      initial,
      form({ email: target.email ?? '', id: target.id, name: 'Borrower' }),
    )

    expect(response.success).toBe(true)
    expect((await stored(target.id)).roles).toEqual(['ROLE_USER'])
    expect(
      (await prisma.loan.findUniqueOrThrow({ where: { bookId: 'lent' } }))
        .userId,
    ).toBe(target.id)
  })

  it('leaves without a name a user whose name is erased', async () => {
    const target = await user()

    const response = await editUser(
      initial,
      form({ email: target.email ?? '', id: target.id, name: '  ' }),
    )

    expect(response.success).toBe(true)
    expect((await stored(target.id)).name).toBeNull()
  })

  describe('emails', () => {
    it('refuses one that another user has, whatever the capitals', async () => {
      await user(['ROLE_USER'], 'taken@example.org')
      const target = await user()

      const response = await editUser(
        initial,
        form({ email: 'Taken@Example.ORG', id: target.id, name: 'Copy' }),
      )

      expect(response.success).toBe(false)
      expect(fieldError(response, 'email')).toBe(
        'Ya hay otro usuario con este correo.',
      )
      expect((await stored(target.id)).email).toBe(target.email)
    })

    it('stores it without capitals, so the sign-in link finds it', async () => {
      const target = await user()

      await editUser(
        initial,
        form({ email: ' Ana.Lopez@Example.org ', id: target.id, name: 'Ana' }),
      )

      expect((await stored(target.id)).email).toBe('ana.lopez@example.org')
    })

    it('refuses one that is not valid', async () => {
      const target = await user()

      const response = await editUser(
        initial,
        form({ email: 'nope', id: target.id, name: 'Nope' }),
      )

      expect(fieldError(response, 'email')).toBeDefined()
      expect((await stored(target.id)).email).toBe(target.email)
    })

    it('refreshes the picture and sends the sign-in links to the new address', async () => {
      const target = await user(MEMBER, 'old.address@example.org')
      const old = await signIn('old.address@example.org')
      expect(await sessionOf(old)).not.toBeNull()

      await editUser(
        initial,
        form({
          email: 'new.address@example.org',
          id: target.id,
          isMember: true,
          name: 'Moved',
        }),
      )

      expect((await stored(target.id)).image).toBe(
        gravatar('new.address@example.org'),
      )
      expect(await sessionOf(old)).toBeNull()
      const fresh = await signIn('new.address@example.org')
      expect((await sessionOf(fresh))?.user.id).toBe(target.id)
      expect(await prisma.user.count()).toBe(1)
    })

    it('keeps the sessions when the email stays, so new roles apply at once', async () => {
      const target = await user(['ROLE_USER'], 'stays@example.org')
      const cookie = await signIn('stays@example.org')

      await editUser(
        initial,
        form({
          email: 'stays@example.org',
          id: target.id,
          isMember: true,
          name: 'Stays',
        }),
      )

      const session = await sessionOf(cookie)
      expect(session?.user.id).toBe(target.id)
      expect((await stored(target.id)).roles).toContain('ROLE_MEMBER')
    })
  })

  describe('the last admin', () => {
    it('cannot lose the role', async () => {
      const only = await user(ADMIN)

      const response = await editUser(
        initial,
        form({ email: only.email ?? '', id: only.id, name: 'Only' }),
      )

      expect(fieldError(response, 'isAdmin')).toBe(
        'Codex necesita al menos un administrador.',
      )
      expect((await stored(only.id)).roles).toContain('ROLE_ADMIN')
    })

    it('keeps the role when two admins lose it at once', async () => {
      const first = await user(ADMIN)
      const second = await user(ADMIN)
      // Holds both rows, so that each change has read the admins before either writes
      const holder = new Client({ connectionString: process.env.DATABASE_URL })
      await holder.connect()
      await holder.query('BEGIN')
      await holder.query(
        'SELECT id FROM "User" WHERE id = ANY($1) FOR UPDATE',
        [[first.id, second.id]],
      )

      const changes = Promise.all(
        [first, second].map((admin) =>
          editUser(
            initial,
            form({ email: admin.email ?? '', id: admin.id, name: 'Twin' }),
          ),
        ),
      )
      await new Promise((resolve) => setTimeout(resolve, 300))
      await holder.query('COMMIT')
      await holder.end()
      const responses = await changes

      expect(responses.filter((response) => response.success)).toHaveLength(1)
      expect(
        await prisma.user.count({ where: { roles: { has: 'ROLE_ADMIN' } } }),
      ).toBe(1)
    })
  })

  describe('ADMIN_EMAILS', () => {
    it('refuses to withdraw the role from its addresses', async () => {
      vi.stubEnv('ADMIN_EMAILS', 'boss@example.org')
      await user(ADMIN)
      const boss = await user(ADMIN, 'boss@example.org')

      const response = await editUser(
        initial,
        form({ email: 'boss@example.org', id: boss.id, name: 'Boss' }),
      )

      expect(fieldError(response, 'isAdmin')).toBe(
        'Su correo está en ADMIN_EMAILS: recupera el rol cada vez que inicia sesión.',
      )
      expect((await stored(boss.id)).roles).toContain('ROLE_ADMIN')
    })
  })

  describe('permissions', () => {
    it.each([
      ['a visitor', undefined],
      ['a user', ['ROLE_USER']],
      ['a member', MEMBER],
    ])('refuses %s', async (_who, roles) => {
      const target = await user()
      signInAs(roles)

      const response = await editUser(
        initial,
        form({
          email: target.email ?? '',
          id: target.id,
          isAdmin: true,
          name: 'Hacker',
        }),
      )

      expect(response.success).toBe(false)
      const saved = await stored(target.id)
      expect(saved.roles).toEqual(['ROLE_USER'])
      expect(saved.name).toBe(target.name)
    })
  })

  it('says so when the user no longer exists', async () => {
    const response = await editUser(
      initial,
      form({ email: 'gone@example.org', id: 'gone', name: 'Gone' }),
    )

    expect(response.success).toBe(false)
  })
})
