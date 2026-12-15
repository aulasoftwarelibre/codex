// @vitest-environment node

import { redirect } from 'next/navigation'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createAppCode,
  signInWithCode,
} from '@/app/(auth)/actions/app-code-actions'
import { auth } from '@/lib/auth/auth'
import { prisma } from '@/lib/prisma/prisma'
import { FormResponse } from '@/lib/zod/form-response'

const request = vi.hoisted(() => ({
  headers: new Headers(),
  set: new Map<string, string>(),
}))

const nextHeaders = vi.hoisted(() => () => ({
  cookies: async () => ({
    delete: (name: string) => request.set.delete(name),
    get: () => undefined,
    set: (name: string, value: string) => request.set.set(name, value),
  }),
  headers: async () => request.headers,
}))

vi.mock('server-only', () => ({}))
vi.mock('next/headers', nextHeaders)
vi.mock('next/headers.js', nextHeaders)
vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}))
vi.mock('next/navigation', () => ({
  redirect: vi.fn(() => {
    throw new Error('NEXT_REDIRECT')
  }),
}))

const BASE_URL = 'http://localhost:3000'
const EMAIL = 'app-code@uco.es'

async function signInByLink(): Promise<string> {
  const mailer = vi.fn(async (_url: string, _init: RequestInit) =>
    Response.json({ success: true }),
  )
  vi.stubGlobal('fetch', mailer)
  await auth.handler(
    new Request(`${BASE_URL}/api/auth/sign-in/magic-link`, {
      body: JSON.stringify({ callbackURL: '/', email: EMAIL }),
      headers: { 'Content-Type': 'application/json', origin: BASE_URL },
      method: 'POST',
    }),
  )
  vi.unstubAllGlobals()

  const { url } = JSON.parse(mailer.mock.calls[0]?.[1].body as string)
  const response = await auth.handler(new Request(url))

  return response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(';')[0])
    .join('; ')
}

/** A browser that has nothing from the one that opened the link. */
function freshBrowser(ip = '203.0.113.7') {
  request.headers = new Headers({ 'x-forwarded-for': ip })
  request.set.clear()
}

function browserWith(cookie: string) {
  request.headers = new Headers({ cookie })
}

async function typeCode(code: string) {
  const data = new FormData()
  data.set('code', code)

  try {
    return await signInWithCode(FormResponse.initialState({ code: '' }), data)
  } catch (error) {
    if ((error as Error).message === 'NEXT_REDIRECT') return 'signed-in'
    throw error
  }
}

async function signedInUser() {
  const cookie = [...request.set.entries()]
    .map(([name, value]) => `${name}=${value}`)
    .join('; ')
  const session = await auth.api.getSession({
    headers: new Headers({ cookie }),
  })

  return session?.user.email
}

async function newCode() {
  browserWith(await signInByLink())
  const created = await createAppCode()
  if (!created.code) throw new Error('No code')

  return created.code
}

describe('the code for the installed app', () => {
  beforeEach(() => {
    vi.stubEnv('MAILER_URL', `${BASE_URL}/api/mailer/`)
    freshBrowser()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('should only be created for someone signed in', async () => {
    expect(await createAppCode()).toEqual({ error: expect.any(String) })
  })

  it('should be short, and stored hashed', async () => {
    const code = await newCode()

    expect(code).toMatch(/^\d{8}$/)
    const stored = await prisma.verification.findMany()
    expect(stored.map((row) => row.identifier).join()).not.toContain(code)
  })

  it('should sign in a browser that shares nothing with the first', async () => {
    const code = await newCode()
    freshBrowser()

    expect(await typeCode(`${code.slice(0, 4)} ${code.slice(4)}`)).toBe(
      'signed-in',
    )
    expect(await signedInUser()).toBe(EMAIL)
  })

  it('should go on to the passkey invitation', async () => {
    const code = await newCode()
    freshBrowser()

    await typeCode(code)

    expect(vi.mocked(redirect)).toHaveBeenCalledWith('/welcome?app')
  })

  it('should work only once', async () => {
    const code = await newCode()
    freshBrowser()
    await typeCode(code)

    freshBrowser('203.0.113.8')
    const again = await typeCode(code)

    expect(again).toMatchObject({ success: false })
    expect(await signedInUser()).toBeUndefined()
  })

  it('should refuse an expired code', async () => {
    const code = await newCode()
    await prisma.verification.updateMany({
      data: { expiresAt: new Date(Date.now() - 1000) },
    })
    freshBrowser()

    expect(await typeCode(code)).toMatchObject({ success: false })
    expect(await signedInUser()).toBeUndefined()
  })

  it('should expire in a few minutes', async () => {
    await newCode()

    const [stored] = await prisma.verification.findMany({
      where: { identifier: { startsWith: 'one-time-token:' } },
    })
    const minutes = ((stored?.expiresAt.getTime() ?? 0) - Date.now()) / 60_000
    expect(minutes).toBeGreaterThan(1)
    expect(minutes).toBeLessThanOrEqual(5)
  })

  it('should refuse a wrong code', async () => {
    await newCode()
    freshBrowser()

    const answer = await typeCode('12345678')

    expect(answer).toMatchObject({
      errors: [expect.objectContaining({ path: ['code'] })],
      success: false,
    })
  })

  it('should block repeated attempts, even with the right code', async () => {
    const code = await newCode()
    freshBrowser()
    for (const wrong of ['11111111', '22222222', '33333333', '44444444']) {
      await typeCode(wrong)
    }
    await typeCode('55555555')

    const answer = await typeCode(code)

    expect(answer).toMatchObject({
      errors: [
        expect.objectContaining({
          message: expect.stringContaining('Demasiados intentos'),
        }),
      ],
    })
    expect(await signedInUser()).toBeUndefined()
  })

  it('should not count the attempts of another address', async () => {
    const code = await newCode()
    freshBrowser('198.51.100.1')
    for (let attempt = 0; attempt < 5; attempt++) await typeCode('11111111')
    freshBrowser('198.51.100.2')

    expect(await typeCode(code)).toBe('signed-in')
  })

  it('should block an address that forges the forwarded header', async () => {
    const code = await newCode()
    for (let attempt = 0; attempt < 5; attempt++) {
      freshBrowser(`10.0.0.${attempt}, 203.0.113.7`)
      await typeCode('11111111')
    }
    freshBrowser('10.0.0.99, 203.0.113.7')

    expect(await typeCode(code)).not.toBe('signed-in')
  })

  it('should not be reachable through the auth routes', async () => {
    const cookie = await signInByLink()
    const generate = await auth.handler(
      new Request(`${BASE_URL}/api/auth/one-time-token/generate`, {
        headers: { cookie, origin: BASE_URL },
      }),
    )
    const verify = await auth.handler(
      new Request(`${BASE_URL}/api/auth/one-time-token/verify`, {
        body: JSON.stringify({ token: '12345678' }),
        headers: { 'Content-Type': 'application/json', origin: BASE_URL },
        method: 'POST',
      }),
    )

    expect(generate.ok).toBe(false)
    expect(verify.status).toBe(404)
  })
})
