import { beforeEach, describe, expect, it, vi } from 'vitest'

import { findMyLoanHistory } from '@/core/loan/infrastructure/actions/find-my-loan-history'
import { findMyLoans } from '@/core/loan/infrastructure/actions/find-my-loans'
import type { UserResponse } from '@/core/user/dto/responses/user.response'
import { me } from '@/core/user/infrastructure/actions/me'
import { prisma } from '@/lib/prisma/prisma'

vi.mock('server-only', () => ({}))
vi.mock('@/core/user/infrastructure/actions/me', () => ({ me: vi.fn() }))

let counter = 0

async function user(roles = ['ROLE_USER', 'ROLE_MEMBER']) {
  counter += 1

  return prisma.user.create({
    data: { email: `person${counter}@example.org`, roles },
  })
}

async function lend(title: string, borrowerId: string, startsAt: Date) {
  counter += 1
  const book = await prisma.book.create({
    data: {
      authors: ['Jane Doe'],
      id: `book-${counter}`,
      state: 'LOANED',
      title,
    },
  })
  await prisma.loan.create({
    data: { bookId: book.id, startsAt, userId: borrowerId },
  })

  return book
}

async function returned(
  title: string,
  borrowerId: string,
  startsAt: Date,
  finishedAt: Date,
) {
  counter += 1
  const book = await prisma.book.create({
    data: { authors: ['Jane Doe'], id: `book-${counter}`, title },
  })
  await prisma.loanRegistry.create({
    data: { bookId: book.id, finishedAt, startsAt, userId: borrowerId },
  })

  return book
}

function signInAs(id: string, roles: string[]) {
  vi.mocked(me).mockResolvedValue({ id, roles } as unknown as UserResponse)
}

describe('findMyLoans', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(me).mockResolvedValue(undefined)
  })

  it('gives nothing to a visitor', async () => {
    const other = await user()
    await lend('Not for you', other.id, new Date())

    expect(await findMyLoans()).toEqual([])
    expect(await findMyLoanHistory()).toEqual([])
  })

  it('lists only the books the person has on loan, the oldest first', async () => {
    const mine = await user()
    const other = await user()
    await lend('Newer', mine.id, new Date('2026-12-05T10:00:00Z'))
    await lend('Older', mine.id, new Date('2026-11-27T10:00:00Z'))
    await lend('Theirs', other.id, new Date('2026-11-01T10:00:00Z'))
    signInAs(mine.id, ['ROLE_USER', 'ROLE_MEMBER'])

    const loans = await findMyLoans()

    expect(loans.map((loan) => loan.title)).toEqual(['Older', 'Newer'])
    expect(loans[0]).toMatchObject({
      authors: ['Jane Doe'],
      startsAt: new Date('2026-11-27T10:00:00Z'),
    })
  })

  it('still lists them after losing the membership', async () => {
    const former = await user(['ROLE_USER'])
    await lend('Still mine', former.id, new Date())
    signInAs(former.id, ['ROLE_USER'])

    expect((await findMyLoans()).map((loan) => loan.title)).toEqual([
      'Still mine',
    ])
  })

  it('lists only the loans the person returned, the latest first', async () => {
    const mine = await user()
    const other = await user()
    await returned(
      'First',
      mine.id,
      new Date('2026-01-01T10:00:00Z'),
      new Date('2026-01-10T10:00:00Z'),
    )
    await returned(
      'Second',
      mine.id,
      new Date('2026-02-01T10:00:00Z'),
      new Date('2026-02-10T10:00:00Z'),
    )
    await returned(
      'Theirs',
      other.id,
      new Date('2026-03-01T10:00:00Z'),
      new Date('2026-03-10T10:00:00Z'),
    )
    await lend('Open', mine.id, new Date())
    signInAs(mine.id, ['ROLE_USER', 'ROLE_MEMBER'])

    const history = await findMyLoanHistory()

    expect(history.map((loan) => loan.title)).toEqual(['Second', 'First'])
    expect(history[0]).toMatchObject({
      finishedAt: new Date('2026-02-10T10:00:00Z'),
      startsAt: new Date('2026-02-01T10:00:00Z'),
    })
  })
})
