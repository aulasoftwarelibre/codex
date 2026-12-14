import { describe, expect, it } from 'vitest'

import { ReturnBookRequest } from '@/core/book/dto/requests/return-book.request'
import { container } from '@/lib/container'
import { prisma } from '@/lib/prisma/prisma'
import {
  createLoan,
  createLoanedBook,
  createUser,
} from '@/tests/examples/factories'
import { UsersExamples } from '@/tests/examples/users.examples'

async function setup() {
  const loanedBook = await createLoanedBook()
  const borrower = await createUser()
  await createLoan(loanedBook, borrower)
  const other = await createUser(UsersExamples.member())

  return { borrower, loanedBook, other }
}

describe('Return book', () => {
  it('should let the borrower return a loaned book', async () => {
    const { borrower, loanedBook } = await setup()

    await container.returnBook.with(
      ReturnBookRequest.with({
        bookId: loanedBook.id.value,
        isAdmin: false,
        userId: borrower.id.value,
      }),
    )

    expect(await prisma.loan.count()).toBe(0)
  })

  it('should let an admin return a book loaned to someone else', async () => {
    const { loanedBook, other } = await setup()

    await container.returnBook.with(
      ReturnBookRequest.with({
        bookId: loanedBook.id.value,
        isAdmin: true,
        userId: other.id.value,
      }),
    )

    expect(await prisma.loan.count()).toBe(0)
  })

  it('should not let another user return the book', async () => {
    const { loanedBook, other } = await setup()

    await expect(
      container.returnBook.with(
        ReturnBookRequest.with({
          bookId: loanedBook.id.value,
          isAdmin: false,
          userId: other.id.value,
        }),
      ),
    ).rejects.toThrow()

    expect(await prisma.loan.count()).toBe(1)
  })
})
