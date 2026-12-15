import { describe, expect, it } from 'vitest'
import { parseCatalogRequest } from '@/core/book/dto/requests/catalog.request'
import { SetBookCoverRequest } from '@/core/book/dto/requests/set-book-cover.request'
import { container } from '@/lib/container'
import { prisma } from '@/lib/prisma/prisma'
import { createAvailableBook } from '@/tests/examples/factories'

const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1])
const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 2])

describe('SetBookCoverUseCase', () => {
  it('should store the cover and serve it', async () => {
    const book = await createAvailableBook()

    await container.setBookCover.with(
      SetBookCoverRequest.with({ data: png, id: book.id.value }),
    )

    const cover = await container.findBookCover.with(book.id.value)
    expect(cover?.contentType).toBe('image/png')
    expect(Array.from(cover?.data ?? [])).toEqual(Array.from(png))
  })

  it('should replace the cover and change the book image url', async () => {
    const book = await createAvailableBook()
    await container.setBookCover.with(
      SetBookCoverRequest.with({ data: png, id: book.id.value }),
    )
    const before = (await container.findBook.with(book.id.value)).image

    await new Promise((resolve) => setTimeout(resolve, 5))
    await container.setBookCover.with(
      SetBookCoverRequest.with({ data: jpeg, id: book.id.value }),
    )

    const after = (await container.findBook.with(book.id.value)).image
    expect(after).not.toEqual(before)
    expect(after).toContain(`/api/books/${book.id.value}/cover`)
    const cover = await container.findBookCover.with(book.id.value)
    expect(cover?.contentType).toBe('image/jpeg')
    expect(
      await prisma.bookCover.count({ where: { bookId: book.id.value } }),
    ).toBe(1)
  })

  it('should reject invalid files and keep the previous cover', async () => {
    const book = await createAvailableBook()
    await container.setBookCover.with(
      SetBookCoverRequest.with({ data: png, id: book.id.value }),
    )

    await expect(
      container.setBookCover.with(
        SetBookCoverRequest.with({
          data: new TextEncoder().encode('nope'),
          id: book.id.value,
        }),
      ),
    ).rejects.toThrowError('La portada debe ser una imagen')

    const cover = await container.findBookCover.with(book.id.value)
    expect(cover?.contentType).toBe('image/png')
  })

  it('should show the generic image for a book without cover', async () => {
    const book = await createAvailableBook()

    const found = await container.findBook.with(book.id.value)

    expect(found.image).toBe('/images/book.jpeg')
    expect(await container.findBookCover.with(book.id.value)).toBeUndefined()
  })

  it('should list books without loading cover data', async () => {
    const book = await createAvailableBook()
    await container.setBookCover.with(
      SetBookCoverRequest.with({ data: png, id: book.id.value }),
    )

    const { books } = await container.findCatalog.with(parseCatalogRequest({}))

    const listed = books.find(({ id }) => id === book.id.value)
    expect(listed?.image).toContain(`/api/books/${book.id.value}/cover?v=`)
    expect(JSON.stringify(listed)).not.toContain('contentType')
  })
})
