import { describe, expect, it } from 'vitest'

import { ApplicationError } from '@/core/common/domain/errors/application-error'
import { container } from '@/lib/container'
import { prisma } from '@/lib/prisma/prisma'
import { bookRequestExamples } from '@/tests/examples/books-request.examples'
import { createAvailableBook } from '@/tests/examples/factories'

describe('CreateBookUseCase', () => {
  it('should create a new book', async () => {
    // Arrange
    const command = bookRequestExamples.create()

    // Act
    await container.createBook.with(command)

    // Assert
    const savedBook = await prisma.book.findFirst({
      where: {
        id: command.id,
      },
    })
    expect(savedBook?.version).toEqual(0)
    expect(savedBook?.state).toEqual('AVAILABLE')
  })

  it('should rejects to create a book with the same id', async () => {
    // Arrange
    const book = await createAvailableBook()
    const command = {
      ...bookRequestExamples.create(),
      id: book.id.value,
    }

    // Act
    const result = async () => await container.createBook.with(command)

    // Assert
    expect(result).rejects.toThrowError(ApplicationError)
  })

  it('should store the ISBN as ISBN-13', async () => {
    // Arrange
    const command = { ...bookRequestExamples.create(), isbn: '0306406152' }

    // Act
    await container.createBook.with(command)

    // Assert
    const savedBook = await prisma.book.findFirst({
      where: { id: command.id },
    })
    expect(savedBook?.isbn).toEqual('9780306406157')
  })

  it('should reject a second book with the same ISBN', async () => {
    // Arrange
    const isbn = '9780306406157'
    await container.createBook.with({
      ...bookRequestExamples.create(),
      isbn,
    })

    // Act
    const result = container.createBook.with({
      ...bookRequestExamples.create(),
      isbn,
    })

    // Assert
    await expect(result).rejects.toThrowError(ApplicationError)
  })

  it('should allow several books without ISBN', async () => {
    await container.createBook.with(bookRequestExamples.create())

    await expect(
      container.createBook.with(bookRequestExamples.create()),
    ).resolves.toBeUndefined()
  })
})
