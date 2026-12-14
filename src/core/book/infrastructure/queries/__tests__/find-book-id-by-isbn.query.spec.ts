import { describe, expect, it } from 'vitest'

import { container } from '@/lib/container'
import { prisma } from '@/lib/prisma/prisma'

describe('FindBookIdByIsbnQuery', () => {
  it('should find the book registered with an ISBN', async () => {
    await prisma.book.create({
      data: {
        authors: ['Jane Doe'],
        id: 'book-id',
        isbn: '9780306406157',
        title: 'A book',
      },
    })

    expect(await container.findBookIdByIsbn.with('9780306406157')).toBe(
      'book-id',
    )
  })

  it('should find nothing for an unregistered ISBN', async () => {
    expect(
      await container.findBookIdByIsbn.with('9780306406157'),
    ).toBeUndefined()
  })
})
