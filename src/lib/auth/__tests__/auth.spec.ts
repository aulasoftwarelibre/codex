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

const get = (path: string, cookie = '') =>
  auth.handler(
    new Request(`${BASE_URL}/api/auth${path}`, {
      headers: { cookie, origin: BASE_URL },
    }),
  )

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

  describe('passkeys', () => {
    it('should offer to register one for the app, to a signed-in user', async () => {
      const cookie = await signIn()

      const response = await get('/passkey/generate-register-options', cookie)

      expect(response.status).toBe(200)
      expect((await response.json()).rp).toEqual({
        id: 'localhost',
        name: 'Codex',
      })
    })

    it('should not offer to register one without a session', async () => {
      const response = await get('/passkey/generate-register-options')

      expect(response.status).toBe(401)
    })

    it('should offer to sign in with one without an email', async () => {
      const response = await get('/passkey/generate-authenticate-options')

      expect(response.status).toBe(200)
      expect((await response.json()).allowCredentials).toBeUndefined()
    })

    describe("someone else's passkey", () => {
      const OWNER = 'auth-spec-owner@uco.es'
      let id: string

      beforeEach(async () => {
        const owner = await prisma.user.create({
          data: { email: OWNER, emailVerified: true, name: 'Owner' },
        })
        const passkey = await prisma.passkey.create({
          data: {
            backedUp: false,
            counter: 0,
            credentialID: 'auth-spec-cred',
            deviceType: 'singleDevice',
            name: 'Portátil',
            publicKey: 'key',
            userId: owner.id,
          },
        })
        id = passkey.id
      })

      afterEach(async () => {
        await prisma.user.deleteMany({ where: { email: OWNER } })
      })

      it('should not be listed', async () => {
        const cookie = await signIn()

        const response = await get('/passkey/list-user-passkeys', cookie)

        expect(await response.json()).toEqual([])
      })

      it('should not be renamed', async () => {
        const cookie = await signIn()

        const response = await post(
          '/passkey/update-passkey',
          { id, name: 'Mío' },
          cookie,
        )

        expect(response.status).toBe(401)
        expect(
          (await prisma.passkey.findUniqueOrThrow({ where: { id } })).name,
        ).toBe('Portátil')
      })

      it('should not be removed', async () => {
        const cookie = await signIn()

        const response = await post('/passkey/delete-passkey', { id }, cookie)

        expect(response.status).toBe(401)
        expect(await prisma.passkey.count({ where: { id } })).toBe(1)
      })
    })
  })

  describe('passkeys of the ADMIN_EMAILS accounts', () => {
    const CREDENTIAL = 'admin-emails-credential'

    const addPasskey = async () =>
      prisma.passkey.create({
        data: {
          backedUp: false,
          counter: 0,
          credentialID: CREDENTIAL,
          deviceType: 'singleDevice',
          name: 'Portátil',
          publicKey: 'key',
          userId: (
            await prisma.user.findUniqueOrThrow({ where: { email: EMAIL } })
          ).id,
        },
      })

    const passkeys = () =>
      prisma.passkey.count({ where: { user: { email: EMAIL } } })

    it('should refuse to register one', async () => {
      const cookie = await signIn()
      vi.stubEnv('ADMIN_EMAILS', EMAIL)

      const response = await get('/passkey/generate-register-options', cookie)

      expect(response.status).toBe(403)
    })

    it('should refuse to sign in with one and open no session', async () => {
      await signIn()
      await addPasskey()
      const sessions = await prisma.session.count()
      vi.stubEnv('ADMIN_EMAILS', EMAIL)

      const response = await post('/passkey/verify-authentication', {
        response: { id: CREDENTIAL },
      })

      expect(response.status).toBe(403)
      expect(response.headers.getSetCookie()).toEqual([])
      expect(await prisma.session.count()).toBe(sessions)
    })

    it('should remove them on the next email sign in', async () => {
      await signIn()
      await addPasskey()
      vi.stubEnv('ADMIN_EMAILS', EMAIL)

      await signIn()

      expect(await passkeys()).toBe(0)
    })

    it('should keep them for an address that is not in ADMIN_EMAILS', async () => {
      await signIn()
      await addPasskey()
      vi.stubEnv('ADMIN_EMAILS', 'someone-else@uco.es')

      await signIn()

      expect(await passkeys()).toBe(1)
    })

    it('should let the address register again once out of ADMIN_EMAILS', async () => {
      const cookie = await signIn()
      vi.stubEnv('ADMIN_EMAILS', EMAIL)
      await get('/passkey/generate-register-options', cookie)
      vi.stubEnv('ADMIN_EMAILS', '')

      const response = await get('/passkey/generate-register-options', cookie)

      expect(response.status).toBe(200)
    })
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
