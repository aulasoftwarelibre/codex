import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ReturnAndWithdrawBookUseCase } from '@/core/book/application/return-and-withdraw-book.use-case'
import {
  restoreBook,
  returnAndWithdrawBook,
  withdrawBook,
} from '@/core/book/infrastructure/actions/withdraw-book'
import { BooksPrisma } from '@/core/book/infrastructure/services/books-prisma.repository'
import { LoansPrisma } from '@/core/loan/infrastructure/services/loans-prisma.repository'
import type { UserResponse } from '@/core/user/dto/responses/user.response'
import { me } from '@/core/user/infrastructure/actions/me'
import { prisma } from '@/lib/prisma/prisma'
import { FormResponse } from '@/lib/zod/form-response'

vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => ({ updateTag: vi.fn() }))
vi.mock('@/core/user/infrastructure/actions/me', () => ({ me: vi.fn() }))

const USER = ['ROLE_USER']
const MEMBER = ['ROLE_USER', 'ROLE_MEMBER']
const ADMIN = ['ROLE_USER', 'ROLE_ADMIN']

function signInAs(roles?: string[]) {
  if (!roles) {
    vi.mocked(me).mockResolvedValue(undefined)
    return
  }
  vi.mocked(me).mockResolvedValue({
    id: 'me',
    roles,
  } as unknown as UserResponse)
}

function formData(values: Record<string, string>) {
  const data = new FormData()
  for (const [key, value] of Object.entries(values)) data.append(key, value)
  return data
}

function withdraw(values: Record<string, string>) {
  return withdrawBook(
    FormResponse.initialState({ bookId: '', note: '', reason: '' }),
    formData(values),
  )
}

function returnAndWithdraw(values: Record<string, string>) {
  return returnAndWithdrawBook(
    FormResponse.initialState({ bookId: '', note: '', reason: '' }),
    formData(values),
  )
}

function restore(bookId: string) {
  return restoreBook(
    FormResponse.initialState({ bookId }),
    formData({ bookId }),
  )
}

const BOOK = '01JBOOK0000000000000000001'
const LENT = '01JBOOK0000000000000000002'
const GONE = '01JBOOK0000000000000000003'

const message = (response: FormResponse<unknown>) =>
  response.success ? undefined : response.errors[0]?.message

const stored = (id: string) => prisma.book.findUniqueOrThrow({ where: { id } })

async function available(id = BOOK) {
  return prisma.book.create({
    data: { authors: ['Jane Doe'], id, title: 'Clean Code' },
  })
}

async function lent(id = LENT) {
  const borrower = await prisma.user.create({
    data: { email: 'lucia@example.org', name: 'Lucía' },
  })
  await prisma.book.create({
    data: { authors: ['Jane Doe'], id, state: 'LOANED', title: 'On loan' },
  })
  await prisma.loan.create({ data: { bookId: id, userId: borrower.id } })
}

async function withdrawn(id = GONE) {
  return prisma.book.create({
    data: {
      authors: ['Jane Doe'],
      id,
      state: 'WITHDRAWN',
      title: 'Lost one',
      withdrawnAt: new Date('2026-11-03T10:00:00Z'),
      withdrawnNote: 'Se quedó en el aula',
      withdrawnReason: 'LOST',
    },
  })
}

describe('withdrawBook', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    signInAs(ADMIN)
  })

  it('withdraws an available book with its reason, note and date', async () => {
    await available()
    const before = new Date()

    const response = await withdraw({
      bookId: BOOK,
      note: 'Se mojó en la mudanza',
      reason: 'DAMAGED',
    })

    expect(response.success).toBe(true)
    const book = await stored(BOOK)
    expect(book).toMatchObject({
      state: 'WITHDRAWN',
      withdrawnNote: 'Se mojó en la mudanza',
      withdrawnReason: 'DAMAGED',
    })
    expect(book.withdrawnAt?.getTime()).toBeGreaterThanOrEqual(
      before.getTime() - 1000,
    )
  })

  it('needs no note', async () => {
    await available()

    await withdraw({ bookId: BOOK, note: '  ', reason: 'LOST' })

    expect(await stored(BOOK)).toMatchObject({
      state: 'WITHDRAWN',
      withdrawnNote: null,
    })
  })

  it('keeps its loans and reviews', async () => {
    await available()
    const reader = await prisma.user.create({
      data: { email: 'reader@example.org', name: 'Reader' },
    })
    await prisma.review.create({
      data: { bookId: BOOK, score: 4, userId: reader.id },
    })
    await prisma.loanRegistry.create({
      data: {
        bookId: BOOK,
        finishedAt: new Date(),
        startsAt: new Date(),
        userId: reader.id,
      },
    })

    await withdraw({ bookId: BOOK, reason: 'DONATED' })

    expect(await prisma.review.count()).toBe(1)
    expect(await prisma.loanRegistry.count()).toBe(1)
  })

  it('refuses a reason it does not know', async () => {
    await available()

    const response = await withdraw({ bookId: BOOK, reason: 'BURNT' })

    expect(response.success).toBe(false)
    expect((await stored(BOOK)).state).toBe('AVAILABLE')
  })

  it('says that a book on loan must be returned first', async () => {
    await lent()

    const response = await withdraw({ bookId: LENT, reason: 'LOST' })

    expect(message(response)).toBe(
      'Este libro está prestado: antes hay que registrar su devolución.',
    )
    expect((await stored(LENT)).state).toBe('LOANED')
  })

  it('does not withdraw a book twice', async () => {
    await withdrawn()

    const response = await withdraw({ bookId: GONE, reason: 'OTHER' })

    expect(response.success).toBe(false)
    expect(await stored(GONE)).toMatchObject({ withdrawnReason: 'LOST' })
  })

  it.each([
    ['a visitor', undefined],
    ['a user', USER],
    ['a member', MEMBER],
  ])('is only for admins, not %s', async (_who, roles) => {
    await available()
    signInAs(roles)

    const response = await withdraw({ bookId: BOOK, reason: 'LOST' })

    expect(response.success).toBe(false)
    expect((await stored(BOOK)).state).toBe('AVAILABLE')
  })
})

describe('restoreBook', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    signInAs(ADMIN)
  })

  it('makes the book available again, without its withdrawal', async () => {
    await withdrawn()

    const response = await restore(GONE)

    expect(response.success).toBe(true)
    expect(await stored(GONE)).toMatchObject({
      state: 'AVAILABLE',
      withdrawnAt: null,
      withdrawnNote: null,
      withdrawnReason: null,
    })
  })

  it('refuses a book that is not withdrawn', async () => {
    await available()

    const response = await restore(BOOK)

    expect(response.success).toBe(false)
    expect((await stored(BOOK)).state).toBe('AVAILABLE')
  })

  it.each([
    ['a visitor', undefined],
    ['a user', USER],
    ['a member', MEMBER],
  ])('is only for admins, not %s', async (_who, roles) => {
    await withdrawn()
    signInAs(roles)

    const response = await restore(GONE)

    expect(response.success).toBe(false)
    expect((await stored(GONE)).state).toBe('WITHDRAWN')
  })
})

describe('returnAndWithdrawBook', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    signInAs(ADMIN)
  })

  it('closes the loan and withdraws the book together', async () => {
    await lent()

    const response = await returnAndWithdraw({
      bookId: LENT,
      note: 'No aparece',
      reason: 'LOST',
    })

    expect(response.success).toBe(true)
    expect(await stored(LENT)).toMatchObject({
      state: 'WITHDRAWN',
      withdrawnNote: 'No aparece',
      withdrawnReason: 'LOST',
    })
    expect(await prisma.loan.count()).toBe(0)
  })

  it('keeps the loan in the history under the borrower', async () => {
    await lent()
    const borrower = await prisma.user.findUniqueOrThrow({
      where: { email: 'lucia@example.org' },
    })

    await returnAndWithdraw({ bookId: LENT, reason: 'LOST' })

    const history = await prisma.loanRegistry.findMany()
    expect(history).toHaveLength(1)
    expect(history[0]).toMatchObject({ bookId: LENT, userId: borrower.id })
    expect(history[0]?.finishedAt).toBeInstanceOf(Date)
  })

  it('changes nothing when the withdrawal cannot be saved', async () => {
    await lent()
    const failing = new ReturnAndWithdrawBookUseCase({
      run: (work) =>
        prisma.$transaction((transaction) => {
          const books = new BooksPrisma(transaction)
          books.save = () => Promise.reject(new Error('boom'))

          return work({ books, loans: new LoansPrisma(transaction) })
        }),
    })

    await expect(
      failing.with({ bookId: LENT, reason: 'LOST' }),
    ).rejects.toThrow()

    expect((await stored(LENT)).state).toBe('LOANED')
    expect(await prisma.loan.count()).toBe(1)
    expect(await prisma.loanRegistry.count()).toBe(0)
  })

  it('tells the admin that the book was returned in the meantime', async () => {
    await available(LENT)

    const response = await returnAndWithdraw({ bookId: LENT, reason: 'LOST' })

    expect(message(response)).toBe(
      'Este libro ya no está prestado: puede que lo hayan devuelto. Recarga la página.',
    )
    expect((await stored(LENT)).state).toBe('AVAILABLE')
  })

  it('refuses a reason it does not know, keeping the loan', async () => {
    await lent()

    const response = await returnAndWithdraw({ bookId: LENT, reason: 'BURNT' })

    expect(response.success).toBe(false)
    expect(await prisma.loan.count()).toBe(1)
  })

  it.each([
    ['a visitor', undefined],
    ['a user', USER],
    ['a member', MEMBER],
  ])('is only for admins, not %s', async (_who, roles) => {
    await lent()
    signInAs(roles)

    const response = await returnAndWithdraw({ bookId: LENT, reason: 'LOST' })

    expect(response.success).toBe(false)
    expect((await stored(LENT)).state).toBe('LOANED')
    expect(await prisma.loan.count()).toBe(1)
  })
})
