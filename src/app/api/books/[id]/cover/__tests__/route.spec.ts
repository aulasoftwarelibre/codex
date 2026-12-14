import { describe, expect, it, vi } from 'vitest'

import { GET } from '@/app/api/books/[id]/cover/route'
import { SetBookCoverRequest } from '@/core/book/dto/requests/set-book-cover.request'
import { container } from '@/lib/container'
import { createAvailableBook } from '@/tests/examples/factories'

vi.mock('server-only', () => ({}))

const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1])
const call = (id: string) =>
  GET(new Request('http://localhost'), { params: Promise.resolve({ id }) })

describe('GET /api/books/[id]/cover', () => {
  it('should serve the stored cover', async () => {
    const book = await createAvailableBook()
    await container.setBookCover.with(
      SetBookCoverRequest.with({ data: png, id: book.id.value }),
    )

    const response = await call(book.id.value)

    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('image/png')
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(png)
  })

  it('should answer 404 for a book without cover', async () => {
    const book = await createAvailableBook()

    expect((await call(book.id.value)).status).toBe(404)
  })
})
