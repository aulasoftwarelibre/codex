import { describe, expect, it } from 'vitest'

import { EditBookRequest } from '@/core/book/dto/requests/edit-book.request'
import { container } from '@/lib/container'
import { prisma } from '@/lib/prisma/prisma'
import { BooksExamples } from '@/tests/examples/books.examples'
import {
  createAvailableBook,
  createLoan,
  createLoanedBook,
  createUser,
} from '@/tests/examples/factories'

const ISBN = '9780306406157'

describe('EditBookUseCase', () => {
  it('should edit a book', async () => {
    // Arrange
    const book = await createAvailableBook()
    const command = EditBookRequest.with({
      authors: book.authors.map((author) => author.value),
      id: book.id.value,
      title: 'A updated title',
    })

    // Act
    await container.editBook.with(command)

    // Assert
    const savedBook = await prisma.book.findFirst({
      where: {
        id: command.id,
      },
    })
    expect(savedBook?.version).toEqual(1)
    expect(savedBook?.title).toEqual(command.title)
  })

  it('should returns an error if book does not exists', async () => {
    // Arrange
    const book = BooksExamples.available()
    const command = EditBookRequest.with({
      authors: book.authors.map((author) => author.value),
      id: book.id.value,
      title: 'A updated title',
    })

    // Act
    const result = async () => await container.editBook.with(command)

    // Assert
    expect(result).rejects.toThrowError()
  })

  it('should add, change and remove the ISBN', async () => {
    const book = await createAvailableBook()
    const edit = (isbn: string | undefined) =>
      container.editBook.with(
        EditBookRequest.with({
          authors: ['Jane Doe'],
          id: book.id.value,
          isbn,
          title: 'A book',
        }),
      )
    const stored = async () =>
      (await prisma.book.findUniqueOrThrow({ where: { id: book.id.value } }))
        .isbn

    await edit(ISBN)
    expect(await stored()).toBe(ISBN)

    await edit('9791032300039')
    expect(await stored()).toBe('9791032300039')

    await edit(undefined)
    expect(await stored()).toBeNull()
  })

  it('should edit a book on loan', async () => {
    const book = await createLoanedBook()
    await createLoan(book, await createUser())

    await container.editBook.with(
      EditBookRequest.with({
        authors: ['Jane Doe'],
        id: book.id.value,
        isbn: ISBN,
        title: 'A lent book',
      }),
    )

    const saved = await prisma.book.findUniqueOrThrow({
      where: { id: book.id.value },
    })
    expect(saved.title).toBe('A lent book')
    expect(saved.isbn).toBe(ISBN)
    expect(saved.state).toBe('LOANED')
  })

  it('should edit a withdrawn book and keep it withdrawn', async () => {
    const book = await createAvailableBook()
    await prisma.book.update({
      data: {
        state: 'WITHDRAWN',
        withdrawnAt: new Date(),
        withdrawnReason: 'LOST',
      },
      where: { id: book.id.value },
    })

    await container.editBook.with(
      EditBookRequest.with({
        authors: ['Jane Doe'],
        id: book.id.value,
        isbn: ISBN,
        title: 'A lost book',
      }),
    )

    const saved = await prisma.book.findUniqueOrThrow({
      where: { id: book.id.value },
    })
    expect(saved.title).toBe('A lost book')
    expect(saved.state).toBe('WITHDRAWN')
    expect(saved.withdrawnReason).toBe('LOST')
  })
})
