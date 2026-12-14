// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { auth } from '@/lib/auth/auth'
import { prisma } from '@/lib/prisma/prisma'

vi.mock('next/cache', () => ({ revalidateTag: vi.fn() }))

const BASE_URL = 'http://localhost:3000'
const EMAIL = 'auth-spec@uco.es'

const post = (path: string, body: object, cookie = '') =>
  auth.handler(
    new Request(`${BASE_URL}/api/auth${path}`, {
      body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json', cookie, origin: BASE_URL },
      method: 'POST',
    }),
  )

async function signIn(): Promise<string> {
  const mailer = vi.fn(async (_url: string, _init: RequestInit) =>
    Response.json({ success: true }),
  )
  vi.stubGlobal('fetch', mailer)
  await post('/sign-in/magic-link', { callbackURL: '/', email: EMAIL })

  const { url } = JSON.parse(mailer.mock.calls[0]?.[1].body as string)
  const response = await auth.handler(new Request(url))

  return response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(';')[0])
    .join('; ')
}

const roles = async () =>
  (await prisma.user.findUniqueOrThrow({ where: { email: EMAIL } })).roles

describe('auth', () => {
  beforeEach(() => {
    vi.stubEnv('MAILER_URL', `${BASE_URL}/api/mailer/`)
    vi.stubEnv('ADMIN_EMAILS', '')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('should sign up new users without privileges', async () => {
    await signIn()

    expect(await roles()).toEqual(['ROLE_USER'])
  })

  it('should grant the admin role on sign in to emails in ADMIN_EMAILS', async () => {
    vi.stubEnv('ADMIN_EMAILS', EMAIL)

    await signIn()

    expect(await roles()).toEqual(['ROLE_USER', 'ROLE_ADMIN'])
  })

  it('should keep what the mailer answers out of the logs', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init: RequestInit) =>
        Response.json({ rejected: init.body }, { status: 502 }),
      ),
    )

    await post('/sign-in/magic-link', { callbackURL: '/', email: EMAIL })

    const logged = log.mock.calls.flat().map(String).join('\n')
    log.mockRestore()
    expect(logged).toContain('502')
    expect(logged).not.toContain(EMAIL)
    expect(logged).not.toContain('token=')
  })

  it('should only accept profile fields on update', async () => {
    const cookie = await signIn()

    const allowed = await post('/update-user', { name: 'Jenny' }, cookie)
    const denied = await post('/update-user', { roles: ['ROLE_ADMIN'] }, cookie)

    expect(allowed.status).toBe(200)
    expect(denied.status).toBe(400)
    expect(await roles()).toEqual(['ROLE_USER'])
  })
})
