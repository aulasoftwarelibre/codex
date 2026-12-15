import { ulid } from 'ulid'
import { describe, expect, it } from 'vitest'

import type { Book } from '@/core/book/domain/model/book.entity'
import type { User } from '@/core/user/domain/model/user.entity'
import { container } from '@/lib/container'
import { prisma } from '@/lib/prisma/prisma'
import { createAvailableBook, createUser } from '@/tests/examples/factories'
import { UsersExamples } from '@/tests/examples/users.examples'

describe('FindMyReviewsQuery', () => {
  it('returns nothing for someone who has written no reviews', async () => {
    const user = await createUser(UsersExamples.basic())

    const response = await container.findMyReviews.with(user.id.value)

    expect(response).toStrictEqual([])
  })

  it('returns only the reviews of that person, with their book, newest first', async () => {
    const mine = await createUser(UsersExamples.basic())
    const other = await createUser(UsersExamples.member())
    const first = await createAvailableBook()
    const second = await createAvailableBook()
    await createReview(first, mine, 4, 'Older', new Date('2026-01-01'))
    await createReview(second, mine, 5, 'Newer', new Date('2026-02-01'))
    await createReview(second, other, 1, 'Not mine', new Date('2026-03-01'))

    const response = await container.findMyReviews.with(mine.id.value)

    expect(response.map((review) => review.title)).toStrictEqual([
      'Newer',
      'Older',
    ])
    expect(response[0]).toMatchObject({
      authors: second.authors.map((author) => author.value),
      bookId: second.id.value,
      bookTitle: second.title.value,
      description: 'description',
      score: 5,
    })
  })

  it('says which reviews are of a withdrawn book', async () => {
    const mine = await createUser(UsersExamples.basic())
    const kept = await createAvailableBook()
    const gone = await createAvailableBook()
    await prisma.book.update({
      data: {
        state: 'WITHDRAWN',
        withdrawnAt: new Date(),
        withdrawnReason: 'LOST',
      },
      where: { id: gone.id.value },
    })
    await createReview(kept, mine, 4, 'Kept', new Date('2026-01-01'))
    await createReview(gone, mine, 5, 'Gone', new Date('2026-02-01'))

    const response = await container.findMyReviews.with(mine.id.value)

    expect(
      response.map(({ title, withdrawn }) => ({ title, withdrawn })),
    ).toStrictEqual([
      { title: 'Gone', withdrawn: true },
      { title: 'Kept', withdrawn: false },
    ])
  })
})

async function createReview(
  book: Book,
  user: User,
  score: number,
  title: string,
  createdAt: Date,
) {
  await prisma.review.create({
    data: {
      bookId: book.id.value,
      createdAt,
      description: 'description',
      id: ulid(),
      score,
      title,
      userId: user.id.value,
    },
  })
}
