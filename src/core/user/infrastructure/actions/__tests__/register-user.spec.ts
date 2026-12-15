// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loanAction } from '@/core/loan/infrastructure/actions/loan-actions'
import type { UserResponse } from '@/core/user/dto/responses/user.response'
import { me } from '@/core/user/infrastructure/actions/me'
import {
  type RegisterUserForm,
  registerUser,
} from '@/core/user/infrastructure/actions/register-user'
import { auth } from '@/lib/auth/auth'
import { prisma } from '@/lib/prisma/prisma'
import { gravatar } from '@/lib/utils/gravatar'
import { FormResponse, fieldError } from '@/lib/zod/form-response'

vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => ({ revalidateTag: vi.fn(), updateTag: vi.fn() }))
vi.mock('@/core/user/infrastructure/actions/me', () => ({ me: vi.fn() }))

const BASE_URL = 'http://localhost:3000'
const BOOK = '01JZ0000000000000000000001'
const MEMBER = ['ROLE_USER', 'ROLE_MEMBER']
const ADMIN = ['ROLE_USER', 'ROLE_ADMIN']

const initial = FormResponse.initialState<RegisterUserForm>({
  email: '',
  isAdmin: false,
  isMember: false,
  name: '',
})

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

function form(fields: {
  email: string
  isAdmin?: boolean
  isMember?: boolean
  name: string
}) {
  const data = new FormData()
  data.set('name', fields.name)
  data.set('email', fields.email)
  if (fields.isMember) data.set('isMember', 'on')
  if (fields.isAdmin) data.set('isAdmin', 'on')

  return data
}

const byEmail = (email: string) => prisma.user.findUnique({ where: { email } })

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

describe('registerUser', () => {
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

  it('stores the name, the email and the roles, and sends no message', async () => {
    const mailer = vi.fn()
    vi.stubGlobal('fetch', mailer)

    const response = await registerUser(
      initial,
      form({
        email: ' Ana.Lopez@Example.org ',
        isAdmin: true,
        isMember: true,
        name: ' Ana López ',
      }),
    )

    expect(response.success).toBe(true)
    const saved = await byEmail('ana.lopez@example.org')
    expect(saved?.name).toBe('Ana López')
    expect(saved?.image).toBe(gravatar('ana.lopez@example.org'))
    expect(saved?.roles).toEqual(
      expect.arrayContaining(['ROLE_USER', 'ROLE_MEMBER', 'ROLE_ADMIN']),
    )
    expect(saved?.roles).toHaveLength(3)
    expect(mailer).not.toHaveBeenCalled()
  })

  it('registers a user without a role, and without a name', async () => {
    await registerUser(initial, form({ email: 'plain@example.org', name: ' ' }))

    const saved = await byEmail('plain@example.org')
    expect(saved?.roles).toEqual(['ROLE_USER'])
    expect(saved?.name).toBeNull()
  })

  it('refuses an email that is already registered, whatever the capitals', async () => {
    await prisma.user.create({
      data: { email: 'taken@example.org', roles: ['ROLE_USER'] },
    })

    const response = await registerUser(
      initial,
      form({ email: 'Taken@Example.ORG', name: 'Copy' }),
    )

    expect(response.success).toBe(false)
    expect(fieldError(response, 'email')).toBe(
      'Ya hay otro usuario con este correo.',
    )
    expect(await prisma.user.count({ where: { name: 'Copy' } })).toBe(0)
  })

  it('refuses an email that is not valid', async () => {
    const response = await registerUser(
      initial,
      form({ email: 'nope', name: 'Nope' }),
    )

    expect(fieldError(response, 'email')).toBeDefined()
    expect(await prisma.user.count({ where: { name: 'Nope' } })).toBe(0)
  })

  it('registers only one of two simultaneous requests for the same email', async () => {
    const responses = await Promise.all(
      [1, 2].map(() =>
        registerUser(
          initial,
          form({ email: 'twin@example.org', name: 'Twin' }),
        ),
      ),
    )

    expect(responses.filter((response) => response.success)).toHaveLength(1)
    expect(await prisma.user.count({ where: { name: 'Twin' } })).toBe(1)
  })

  it('lets the person sign in with the link and find the same account and roles', async () => {
    await registerUser(
      initial,
      form({
        email: 'Newcomer@Example.org',
        isMember: true,
        name: 'Recién Llegada',
      }),
    )
    const registered = await byEmail('newcomer@example.org')

    const cookie = await signIn('newcomer@example.org')

    const session = await sessionOf(cookie)
    expect(session?.user.id).toBe(registered?.id)
    expect(session?.user.name).toBe('Recién Llegada')
    expect((await byEmail('newcomer@example.org'))?.roles).toEqual(MEMBER)
    expect(await prisma.user.count({ where: { name: 'Recién Llegada' } })).toBe(
      1,
    )
  })

  it('lets a registered member borrow on the first visit', async () => {
    await prisma.book.create({
      data: { authors: ['A'], id: BOOK, state: 'AVAILABLE', title: 'Free' },
    })
    await registerUser(
      initial,
      form({ email: 'first@example.org', isMember: true, name: 'First' }),
    )
    const registered = await byEmail('first@example.org')
    await signIn('first@example.org')
    vi.mocked(me).mockResolvedValue({
      email: registered?.email,
      id: registered?.id,
      roles: registered?.roles,
    } as unknown as UserResponse)
    const loan = new FormData()
    loan.set('action', 'loan')
    loan.set('bookId', BOOK)

    const response = await loanAction(
      FormResponse.initialState({ action: '', bookId: '' }),
      loan,
    )

    expect(response.success).toBe(true)
    expect(
      (await prisma.loan.findUniqueOrThrow({ where: { bookId: BOOK } })).userId,
    ).toBe(registered?.id)
  })

  describe('permissions', () => {
    it.each([
      ['a visitor', undefined],
      ['a user', ['ROLE_USER']],
      ['a member', MEMBER],
    ])('refuses %s', async (_who, roles) => {
      signInAs(roles)

      const response = await registerUser(
        initial,
        form({ email: 'hacker@example.org', isAdmin: true, name: 'Hacker' }),
      )

      expect(response.success).toBe(false)
      expect(await byEmail('hacker@example.org')).toBeNull()
    })
  })
})
