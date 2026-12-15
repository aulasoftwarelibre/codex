import { ulid } from 'ulid'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { UserResponse } from '@/core/user/dto/responses/user.response'
import { me } from '@/core/user/infrastructure/actions/me'
import { prisma } from '@/lib/prisma/prisma'
import { FormResponse } from '@/lib/zod/form-response'
import { createAvailableBook, createUser } from '@/tests/examples/factories'
import { UsersExamples } from '@/tests/examples/users.examples'
import { deleteReview } from '../delete-review'
import { getReviewStats } from '../get-review-stats'
import { getReviews } from '../get-reviews'
import { type SaveReviewForm, saveReview } from '../save-review'

vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => ({ updateTag: vi.fn() }))
vi.mock('@/core/user/infrastructure/actions/me', () => ({ me: vi.fn() }))

function signInAs(id: string | undefined, roles = ['ROLE_USER']) {
  vi.mocked(me).mockResolvedValue(
    id ? ({ id, roles } as unknown as UserResponse) : undefined,
  )
}

function formData(values: Record<string, string>) {
  const data = new FormData()
  for (const [key, value] of Object.entries(values)) data.append(key, value)
  return data
}

const write = (bookId: string, values: Partial<SaveReviewForm> = {}) =>
  saveReview(
    FormResponse.initialState<SaveReviewForm>({
      bookId,
      description: '',
      id: '',
      score: '5',
      title: '',
    }),
    formData({
      bookId,
      description: 'Se lee de un tirón',
      score: '4',
      title: 'Muy bueno',
      ...values,
    }),
  )

const remove = (id: string) =>
  deleteReview(FormResponse.initialState({ id }), formData({ id }))

const otherUser = () =>
  prisma.user.create({
    data: { email: 'other@example.com', id: ulid(), roles: ['ROLE_USER'] },
  })

async function memberWithReview() {
  const book = await createAvailableBook()
  const author = await createUser(UsersExamples.member())
  signInAs(author.id.value)
  await write(book.id.value)
  const review = await prisma.review.findFirstOrThrow()

  return { author, book, review }
}

describe('reviews', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    signInAs(undefined)
  })

  it('should not let a visitor write a review', async () => {
    const book = await createAvailableBook()

    const response = await write(book.id.value)

    expect(response.success).toBe(false)
    expect(await prisma.review.count()).toBe(0)
  })

  it('should not let anyone review a withdrawn book', async () => {
    const book = await createAvailableBook()
    const admin = await createUser(UsersExamples.basic())
    await prisma.book.update({
      data: {
        state: 'WITHDRAWN',
        withdrawnAt: new Date(),
        withdrawnReason: 'LOST',
      },
      where: { id: book.id.value },
    })
    signInAs(admin.id.value, ['ROLE_USER', 'ROLE_ADMIN'])

    const response = await write(book.id.value)

    expect(response.success).toBe(false)
    expect(!response.success && response.errors[0]?.message).toBe(
      'Este libro no está en el catálogo.',
    )
    expect(await prisma.review.count()).toBe(0)
  })

  it('should create a review', async () => {
    const { author, book, review } = await memberWithReview()

    expect(review).toMatchObject({
      bookId: book.id.value,
      score: 4,
      title: 'Muy bueno',
      userId: author.id.value,
    })
  })

  it('should update the review the user already has instead of failing', async () => {
    const { author, book, review } = await memberWithReview()
    signInAs(author.id.value)

    const response = await write(book.id.value, {
      score: '2',
      title: 'Ya no tanto',
    })

    expect(response.success).toBe(true)
    const reviews = await prisma.review.findMany()
    expect(reviews).toHaveLength(1)
    expect(reviews[0]).toMatchObject({
      id: review.id,
      score: 2,
      title: 'Ya no tanto',
    })
  })

  it('should take the author from the session and not from the form', async () => {
    const book = await createAvailableBook()
    const author = await createUser(UsersExamples.member())
    const other = await otherUser()
    signInAs(author.id.value)

    await write(book.id.value, {
      id: ulid(),
      userId: other.id,
    } as never)

    const review = await prisma.review.findFirstOrThrow()
    expect(review.userId).toBe(author.id.value)
  })

  it('should keep one review per user and book, and one per user in other books', async () => {
    const { author, book } = await memberWithReview()
    const second = await createAvailableBook()
    signInAs(author.id.value)

    await write(book.id.value)
    await write(second.id.value)

    expect(await prisma.review.count()).toBe(2)
  })

  it('should update the reviews and the spread of scores', async () => {
    const { book } = await memberWithReview()

    expect(await getReviews(book.id.value)).toHaveLength(1)
    expect(await getReviewStats(book.id.value)).toContainEqual({
      reviews: 1,
      score: 4,
    })
  })

  it('should not let the author be someone else when editing', async () => {
    const { book, review } = await memberWithReview()
    const other = await otherUser()
    signInAs(other.id, ['ROLE_USER', 'ROLE_ADMIN'])

    await write(book.id.value, { id: review.id, title: 'Hackeada' })

    const mine = await prisma.review.findUnique({ where: { id: review.id } })
    expect(mine?.title).toBe('Muy bueno')
  })

  describe('deleting', () => {
    it('should let the author delete it', async () => {
      const { author, review } = await memberWithReview()
      signInAs(author.id.value)

      const response = await remove(review.id)

      expect(response.success).toBe(true)
      expect(await prisma.review.count()).toBe(0)
    })

    it('should let an admin delete anyone review', async () => {
      const { review } = await memberWithReview()
      signInAs('admin-1', ['ROLE_USER', 'ROLE_ADMIN'])

      const response = await remove(review.id)

      expect(response.success).toBe(true)
      expect(await prisma.review.count()).toBe(0)
    })

    it('should not let someone else delete it', async () => {
      const { review } = await memberWithReview()
      signInAs('somebody-else', ['ROLE_USER', 'ROLE_MEMBER'])

      const response = await remove(review.id)

      expect(response.success).toBe(false)
      expect(await prisma.review.count()).toBe(1)
    })

    it('should not let a visitor delete it', async () => {
      const { review } = await memberWithReview()
      signInAs(undefined)

      const response = await remove(review.id)

      expect(response.success).toBe(false)
      expect(await prisma.review.count()).toBe(1)
    })
  })
})
