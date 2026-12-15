// @vitest-environment node
import { Client } from 'pg'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { parseCatalogRequest } from '@/core/book/dto/requests/catalog.request'
import { findCatalog } from '@/core/book/infrastructure/actions/find-catalog'
import { parseManagementLoansRequest } from '@/core/loan/dto/requests/management-loans.request'
import { findManagementLoans } from '@/core/loan/infrastructure/actions/find-management-loans'
import { getHistoricalLoans } from '@/core/loan/infrastructure/actions/get-historical-loans'
import { getReviewStats } from '@/core/review/infrastructure/actions/get-review-stats'
import type { UserResponse } from '@/core/user/dto/responses/user.response'
import {
  type DeleteUserForm,
  deleteUser,
} from '@/core/user/infrastructure/actions/delete-user'
import { me } from '@/core/user/infrastructure/actions/me'
import { auth } from '@/lib/auth/auth'
import { prisma } from '@/lib/prisma/prisma'
import { FormResponse, fieldError } from '@/lib/zod/form-response'

vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => ({
  revalidateTag: vi.fn(),
  unstable_cache:
    <A extends unknown[]>(fn: (...args: A) => Promise<unknown>) =>
    (...args: A) =>
      fn(...args),
  updateTag: vi.fn(),
}))
vi.mock('@/core/user/infrastructure/actions/me', () => ({ me: vi.fn() }))

const BASE_URL = 'http://localhost:3000'
const MEMBER = ['ROLE_USER', 'ROLE_MEMBER']
const ADMIN = ['ROLE_USER', 'ROLE_ADMIN']

let counter = 0

async function user(roles: string[] = MEMBER, email?: string) {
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

async function book(title = 'Clean Code') {
  counter += 1

  return prisma.book.create({
    data: { authors: ['Robert C. Martin'], id: `book-${counter}`, title },
  })
}

const signInAs = (roles: string[] | undefined, id = 'me') =>
  vi
    .mocked(me)
    .mockResolvedValue(
      roles
        ? ({ email: 'me@example.org', id, roles } as unknown as UserResponse)
        : undefined,
    )

const initial = FormResponse.initialState<DeleteUserForm>({
  email: '',
  id: '',
})

function form(id: string, email: string) {
  const data = new FormData()
  data.set('id', id)
  data.set('email', email)

  return data
}

const exists = async (id: string) =>
  (await prisma.user.findUnique({ where: { id } })) !== null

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

describe('deleteUser', () => {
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

  it('deletes the user once their email is typed, whatever the capitals', async () => {
    const target = await user(MEMBER, 'noelia.vargas@example.org')

    const response = await deleteUser(
      initial,
      form(target.id, ' Noelia.Vargas@Example.ORG '),
    )

    expect(response.success).toBe(true)
    expect(await exists(target.id)).toBe(false)
  })

  it('refuses another email, and keeps the user', async () => {
    const target = await user()

    const response = await deleteUser(
      initial,
      form(target.id, 'someone.else@example.org'),
    )

    expect(fieldError(response, 'email')).toBe(
      'El correo no coincide con el del usuario.',
    )
    expect(await exists(target.id)).toBe(true)
  })

  it('refuses a user with open loans, and keeps the user', async () => {
    const target = await user()
    const lent = await book()
    await prisma.book.update({
      data: { state: 'LOANED' },
      where: { id: lent.id },
    })
    await prisma.loan.create({ data: { bookId: lent.id, userId: target.id } })

    const response = await deleteUser(
      initial,
      form(target.id, target.email ?? ''),
    )

    expect(fieldError(response, 'id')).toBe(
      'Tiene 1 préstamo abierto: antes hay que registrar su devolución.',
    )
    expect(await exists(target.id)).toBe(true)
  })

  it('stops their open sessions at once', async () => {
    const target = await user(MEMBER, 'leaving@example.org')
    const cookie = await signIn('leaving@example.org')
    expect((await sessionOf(cookie))?.user.id).toBe(target.id)

    await deleteUser(initial, form(target.id, 'leaving@example.org'))

    expect(await sessionOf(cookie)).toBeNull()
    expect(await prisma.account.count({ where: { userId: target.id } })).toBe(0)
  })

  it('removes their passkeys, so no device can sign in as them', async () => {
    const target = await user()
    await prisma.passkey.create({
      data: {
        backedUp: false,
        counter: 0,
        credentialID: `credential-${target.id}`,
        deviceType: 'singleDevice',
        publicKey: 'key',
        userId: target.id,
      },
    })

    await deleteUser(initial, form(target.id, target.email ?? ''))

    expect(await prisma.passkey.count({ where: { userId: target.id } })).toBe(0)
  })

  describe('their history', () => {
    it('keeps their past loans without anything that identifies them', async () => {
      const target = await user()
      const read = await book()
      await prisma.loanRegistry.create({
        data: {
          bookId: read.id,
          finishedAt: new Date('2026-02-01'),
          startsAt: new Date('2026-01-01'),
          userId: target.id,
        },
      })

      await deleteUser(initial, form(target.id, target.email ?? ''))

      const history = await getHistoricalLoans(read.id)
      expect(history).toHaveLength(1)
      expect(history[0]?.user).toBeUndefined()
      const past = await findManagementLoans({
        ...parseManagementLoansRequest({}),
        tab: 'past',
      })
      expect(past?.loans).toHaveLength(1)
      expect(past?.loans[0]?.user).toBeUndefined()
    })

    it('removes their reviews from the scores and counts', async () => {
      const target = await user()
      const other = await user()
      const reviewed = await book()
      await prisma.review.create({
        data: { bookId: reviewed.id, score: 1, userId: target.id },
      })
      await prisma.review.create({
        data: { bookId: reviewed.id, score: 5, userId: other.id },
      })

      await deleteUser(initial, form(target.id, target.email ?? ''))

      const [shown] = (await findCatalog(parseCatalogRequest({}))).books
      expect(shown?.reviews).toBe(1)
      expect(shown?.score).toBe(5)
      expect(await getReviewStats(reviewed.id)).toContainEqual({
        reviews: 0,
        score: 1,
      })
    })
  })

  describe('admins', () => {
    it('deletes an admin while another remains', async () => {
      await user(ADMIN)
      const target = await user(ADMIN)

      const response = await deleteUser(
        initial,
        form(target.id, target.email ?? ''),
      )

      expect(response.success).toBe(true)
      expect(await exists(target.id)).toBe(false)
    })

    it('refuses to delete the last one', async () => {
      const only = await user(ADMIN)

      const response = await deleteUser(
        initial,
        form(only.id, only.email ?? ''),
      )

      expect(fieldError(response, 'id')).toBe(
        'Codex necesita al menos un administrador.',
      )
      expect(await exists(only.id)).toBe(true)
    })

    it('keeps one when the last two are deleted at once', async () => {
      const first = await user(ADMIN)
      const second = await user(ADMIN)
      // Holds both rows, so that each deletion has counted the admins before either writes
      const holder = new Client({ connectionString: process.env.DATABASE_URL })
      await holder.connect()
      await holder.query('BEGIN')
      await holder.query(
        'SELECT id FROM "User" WHERE id = ANY($1) FOR UPDATE',
        [[first.id, second.id]],
      )

      const deletions = Promise.all(
        [first, second].map((admin) =>
          deleteUser(initial, form(admin.id, admin.email ?? '')),
        ),
      )
      await new Promise((resolve) => setTimeout(resolve, 300))
      await holder.query('COMMIT')
      await holder.end()
      const responses = await deletions

      expect(responses.filter((response) => response.success)).toHaveLength(1)
      expect(
        await prisma.user.count({ where: { roles: { has: 'ROLE_ADMIN' } } }),
      ).toBe(1)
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

      const response = await deleteUser(
        initial,
        form(target.id, target.email ?? ''),
      )

      expect(response.success).toBe(false)
      expect(await exists(target.id)).toBe(true)
    })
  })

  it('says so when the user no longer exists', async () => {
    const response = await deleteUser(initial, form('gone', 'gone@example.org'))

    expect(fieldError(response, 'id')).toBe('Este usuario ya no existe.')
  })
})
