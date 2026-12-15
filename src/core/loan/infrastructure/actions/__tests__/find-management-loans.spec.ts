import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  type ManagementLoansRequest,
  parseManagementLoansRequest,
} from '@/core/loan/dto/requests/management-loans.request'
import { findManagementLoans } from '@/core/loan/infrastructure/actions/find-management-loans'
import type { UserResponse } from '@/core/user/dto/responses/user.response'
import { me } from '@/core/user/infrastructure/actions/me'
import { prisma } from '@/lib/prisma/prisma'

vi.mock('server-only', () => ({}))
vi.mock('@/core/user/infrastructure/actions/me', () => ({ me: vi.fn() }))

const request = (
  patch: Partial<ManagementLoansRequest> = {},
): ManagementLoansRequest => ({ ...parseManagementLoansRequest({}), ...patch })

let counter = 0

async function user(name: string) {
  counter += 1

  return prisma.user.create({
    data: { email: `person${counter}@example.org`, name },
  })
}

async function book(title: string, state: 'AVAILABLE' | 'LOANED') {
  counter += 1

  return prisma.book.create({
    data: { authors: ['Jane Doe'], id: `book-${counter}`, state, title },
  })
}

const today = new Date('2026-12-15T12:00:00Z')

const daysAgo = (days: number) => new Date(today.getTime() - days * 86_400_000)

async function lend(title: string, borrower: string, startsAt: Date) {
  const lent = await book(title, 'LOANED')
  await prisma.loan.create({
    data: { bookId: lent.id, startsAt, userId: borrower },
  })

  return lent
}

async function returned(
  title: string,
  borrower: string,
  startsAt: Date,
  finishedAt: Date,
) {
  const back = await book(title, 'AVAILABLE')
  await prisma.loanRegistry.create({
    data: { bookId: back.id, finishedAt, startsAt, userId: borrower },
  })

  return back
}

const signInAs = (roles: string[]) =>
  vi
    .mocked(me)
    .mockResolvedValue({ id: 'me', roles } as unknown as UserResponse)

const titles = async (patch?: Partial<ManagementLoansRequest>) =>
  (await findManagementLoans(request(patch)))?.loans.map((l) => l.book.title)

describe('findManagementLoans', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers({ now: today, toFake: ['Date'] })
    signInAs(['ROLE_USER', 'ROLE_ADMIN'])
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('permissions', () => {
    it.each([
      ['a visitor', undefined],
      ['a user', ['ROLE_USER']],
      ['a member', ['ROLE_USER', 'ROLE_MEMBER']],
    ])('gives nothing to %s', async (_who, roles) => {
      const borrower = await user('Marta')
      await lend('Secret', borrower.id, daysAgo(3))
      if (roles) signInAs(roles)
      else vi.mocked(me).mockResolvedValue(undefined)

      expect(await findManagementLoans(request())).toBeUndefined()
    })
  })

  describe('open loans', () => {
    it('lists the longest first with book, borrower, start and days', async () => {
      const marta = await user('Marta Cabello')
      const lucia = await user('Lucía Romero')
      await lend('Recent', marta.id, daysAgo(5))
      const old = await lend('Old', lucia.id, daysAgo(41))
      await lend('Middle', marta.id, daysAgo(17))

      const result = await findManagementLoans(request())

      expect(result?.loans.map((l) => l.book.title)).toEqual([
        'Old',
        'Middle',
        'Recent',
      ])
      expect(result?.loans[0]).toMatchObject({
        book: { authors: ['Jane Doe'], id: old.id, title: 'Old' },
        days: 41,
        user: { name: 'Lucía Romero' },
      })
      expect(result?.loans[0]?.startsAt).toBeInstanceOf(Date)
    })

    it('shows a borrower without a name by their email', async () => {
      const borrower = await prisma.user.create({
        data: { email: 'noname@example.org', name: null },
      })
      await lend('Lent', borrower.id, daysAgo(3))

      const result = await findManagementLoans(request())

      expect(result?.loans[0]?.user?.name).toBe('noname@example.org')
    })

    it('stands out from 90 days, not before', async () => {
      const marta = await user('Marta')
      await lend('Eighty nine', marta.id, daysAgo(89))
      await lend('Ninety', marta.id, daysAgo(90))
      await lend('Ninety one', marta.id, daysAgo(91))

      const result = await findManagementLoans(request())

      expect(result?.loans.map((l) => [l.book.title, l.days, l.long])).toEqual([
        ['Ninety one', 91, true],
        ['Ninety', 90, true],
        ['Eighty nine', 89, false],
      ])
    })

    it('counts calendar days, not elapsed hours', async () => {
      const marta = await user('Marta')
      // 23:30 in Spain yesterday, 00:30 today: one hour, one calendar day
      vi.setSystemTime(new Date('2026-12-15T23:30:00Z'))
      await lend('Yesterday', marta.id, new Date('2026-12-15T22:30:00Z'))

      expect((await findManagementLoans(request()))?.loans[0]?.days).toBe(1)
    })
  })

  describe('past loans', () => {
    it('lists both dates, the latest return first', async () => {
      const marta = await user('Marta')
      await returned('First back', marta.id, daysAgo(40), daysAgo(30))
      await returned('Last back', marta.id, daysAgo(20), daysAgo(2))
      await lend('Still open', marta.id, daysAgo(1))

      const result = await findManagementLoans(request({ tab: 'past' }))

      expect(result?.loans.map((l) => l.book.title)).toEqual([
        'Last back',
        'First back',
      ])
      expect(result?.loans[0]?.startsAt).toBeInstanceOf(Date)
      expect(result?.loans[0]?.finishedAt).toBeInstanceOf(Date)
    })

    it('counts the days the book was out', async () => {
      const marta = await user('Marta')
      await returned('Back', marta.id, daysAgo(40), daysAgo(30))

      expect(
        (await findManagementLoans(request({ tab: 'past' })))?.loans[0]?.days,
      ).toBe(10)
    })
  })

  describe('counts, search and paging', () => {
    it('counts both tabs whatever the tab and the search', async () => {
      const marta = await user('Marta')
      await lend('One', marta.id, daysAgo(3))
      await lend('Two', marta.id, daysAgo(4))
      await returned('Three', marta.id, daysAgo(9), daysAgo(8))

      const result = await findManagementLoans(
        request({ query: 'one', tab: 'past' }),
      )

      expect(result?.counts).toEqual({ open: 2, past: 1 })
      expect(result?.total).toBe(0)
    })

    it('searches the book and the borrower, ignoring capitals', async () => {
      const marta = await user('Marta Cabello')
      const lucia = await user('Lucía Romero')
      await lend('Refactoring', marta.id, daysAgo(3))
      await lend('Perl', lucia.id, daysAgo(4))

      expect(await titles({ query: 'REFACT' })).toEqual(['Refactoring'])
      expect(await titles({ query: 'romero' })).toEqual(['Perl'])
    })

    it('pages by 20 and goes to the last page when asked past it', async () => {
      const marta = await user('Marta')
      for (let i = 0; i < 25; i += 1) {
        await lend(
          `Book ${String(i).padStart(2, '0')}`,
          marta.id,
          daysAgo(100 - i),
        )
      }

      const first = await findManagementLoans(request())
      const second = await findManagementLoans(request({ page: 2 }))
      const past = await findManagementLoans(request({ page: 9 }))

      expect(first?.loans).toHaveLength(20)
      expect(first?.total).toBe(25)
      expect(second?.loans.map((l) => l.book.title)).toEqual([
        'Book 20',
        'Book 21',
        'Book 22',
        'Book 23',
        'Book 24',
      ])
      expect(past?.page).toBe(2)
    })
  })
})
