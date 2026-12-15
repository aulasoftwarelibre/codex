// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { UserResponse } from '@/core/user/dto/responses/user.response'
import { deleteMyAccount } from '@/core/user/infrastructure/actions/delete-my-account'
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
      email: email ?? `mine${counter}@example.org`,
      id: `mine-${counter}`,
      name: `Person ${counter}`,
      roles,
    },
  })
}

const signInAs = (id: string, email: string, roles: string[] = MEMBER) =>
  vi
    .mocked(me)
    .mockResolvedValue({ email, id, roles } as unknown as UserResponse)

const initial = FormResponse.initialState<DeleteUserForm>({ email: '', id: '' })

function form(email: string, id?: string) {
  const data = new FormData()
  data.set('email', email)
  if (id) data.set('id', id)

  return data
}

const exists = async (id: string) =>
  (await prisma.user.findUnique({ where: { id } })) !== null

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

describe('deleteMyAccount', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubEnv('MAILER_URL', `${BASE_URL}/api/mailer/`)
    vi.stubEnv('ADMIN_EMAILS', '')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('deletes the account of whoever is signed in, once their email is typed', async () => {
    const mine = await user(MEMBER, 'Me.Myself@example.org')
    signInAs(mine.id, mine.email ?? '')

    const response = await deleteMyAccount(
      initial,
      form(' me.myself@EXAMPLE.org '),
    )

    expect(response.success).toBe(true)
    expect(await exists(mine.id)).toBe(false)
  })

  it('ignores any id in the form: another account stays', async () => {
    const mine = await user()
    const other = await user()
    signInAs(mine.id, mine.email ?? '')

    await deleteMyAccount(initial, form(mine.email ?? '', other.id))

    expect(await exists(other.id)).toBe(true)
    expect(await exists(mine.id)).toBe(false)
  })

  it('refuses a visitor', async () => {
    const other = await user()
    vi.mocked(me).mockResolvedValue(undefined)

    const response = await deleteMyAccount(initial, form(other.email ?? ''))

    expect(response.success).toBe(false)
    expect(await exists(other.id)).toBe(true)
  })

  it('refuses someone else’s email, and keeps the account', async () => {
    const mine = await user()
    signInAs(mine.id, mine.email ?? '')

    const response = await deleteMyAccount(
      initial,
      form('someone.else@example.org'),
    )

    expect(fieldError(response, 'email')).toBe(
      'El correo no coincide con el del usuario.',
    )
    expect(await exists(mine.id)).toBe(true)
  })

  it('refuses with books on loan, and keeps the account', async () => {
    const mine = await user()
    signInAs(mine.id, mine.email ?? '')
    const lent = await prisma.book.create({
      data: {
        authors: ['A'],
        id: `book-${mine.id}`,
        state: 'LOANED',
        title: 'Clean Code',
      },
    })
    await prisma.loan.create({ data: { bookId: lent.id, userId: mine.id } })

    const response = await deleteMyAccount(initial, form(mine.email ?? ''))

    expect(fieldError(response, 'id')).toBe(
      'Tiene 1 préstamo abierto: antes hay que registrar su devolución.',
    )
    expect(await exists(mine.id)).toBe(true)
  })

  it('refuses the last admin, and keeps the account', async () => {
    await prisma.user.deleteMany({
      where: { roles: { has: 'ROLE_ADMIN' } },
    })
    const mine = await user(ADMIN)
    signInAs(mine.id, mine.email ?? '', ADMIN)

    const response = await deleteMyAccount(initial, form(mine.email ?? ''))

    expect(fieldError(response, 'id')).toBe(
      'Codex necesita al menos un administrador.',
    )
    expect(await exists(mine.id)).toBe(true)
  })

  it('lets an admin go when another one stays', async () => {
    const mine = await user(ADMIN)
    await user(ADMIN)
    signInAs(mine.id, mine.email ?? '', ADMIN)

    const response = await deleteMyAccount(initial, form(mine.email ?? ''))

    expect(response.success).toBe(true)
    expect(await exists(mine.id)).toBe(false)
  })

  it('stops their sessions, and signing in again makes a new account without roles or history', async () => {
    const mine = await user(ADMIN, 'back@example.org')
    await user(ADMIN)
    const cookie = await signIn('back@example.org')
    signInAs(mine.id, 'back@example.org', ADMIN)

    await deleteMyAccount(initial, form('back@example.org'))
    expect(
      await auth.api.getSession({ headers: new Headers({ cookie }) }),
    ).toBeNull()

    const again = await signIn('back@example.org')
    const session = await auth.api.getSession({
      headers: new Headers({ cookie: again }),
    })
    expect(session?.user.id).not.toBe(mine.id)
    const created = await prisma.user.findUniqueOrThrow({
      where: { id: session?.user.id },
    })
    expect(created.roles).not.toContain('ROLE_ADMIN')
    expect(created.roles).not.toContain('ROLE_MEMBER')
  })

  it('removes their passkeys with the account', async () => {
    const mine = await user()
    signInAs(mine.id, mine.email ?? '')
    await prisma.passkey.create({
      data: {
        backedUp: false,
        counter: 0,
        credentialID: `credential-${mine.id}`,
        deviceType: 'singleDevice',
        publicKey: 'key',
        userId: mine.id,
      },
    })

    await deleteMyAccount(initial, form(mine.email ?? ''))

    expect(await prisma.passkey.count({ where: { userId: mine.id } })).toBe(0)
  })

  it('leaves the admin delete action alone: it still needs an admin', async () => {
    const mine = await user()
    signInAs(mine.id, mine.email ?? '')

    const response = await deleteUser(initial, form(mine.email ?? '', mine.id))

    expect(response.success).toBe(false)
    expect(await exists(mine.id)).toBe(true)
  })
})
