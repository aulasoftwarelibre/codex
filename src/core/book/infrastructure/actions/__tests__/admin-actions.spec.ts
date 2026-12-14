import amazon from 'amazon-buddy'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { Cover } from '@/core/book/domain/model/cover'
import { createBook } from '@/core/book/infrastructure/actions/create-book'
import { editBook } from '@/core/book/infrastructure/actions/edit-book'
import { importBook } from '@/core/book/infrastructure/actions/import-book'
import type { UserResponse } from '@/core/user/dto/responses/user.response'
import { me } from '@/core/user/infrastructure/actions/me'
import { container } from '@/lib/container'
import { FormResponse } from '@/lib/zod/form-response'

vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => ({ updateTag: vi.fn() }))
vi.mock('amazon-buddy', () => ({ default: { asin: vi.fn() } }))
vi.mock('@/core/user/infrastructure/actions/me', () => ({ me: vi.fn() }))
vi.mock('@/lib/container', () => ({
  container: {
    createBook: { with: vi.fn() },
    editBook: { with: vi.fn() },
    setBookCover: { with: vi.fn() },
  },
}))

const book = {
  authors: 'Jane Doe',
  id: 'book-id',
  title: 'A book',
}
const asin = { asin: 'B000000000' }

function formData(values: Record<string, string | Blob>) {
  const data = new FormData()
  for (const [key, value] of Object.entries(values)) data.append(key, value)
  return data
}

const actions = [
  {
    name: 'createBook',
    run: () => createBook(FormResponse.initialState(book), formData(book)),
    useCase: container.createBook,
  },
  {
    name: 'editBook',
    run: () => editBook(FormResponse.initialState(book), formData(book)),
    useCase: container.editBook,
  },
  {
    name: 'importBook',
    run: () => importBook(FormResponse.initialState(asin), formData(asin)),
    useCase: container.createBook,
  },
]

const withRoles = (roles: string[]) =>
  vi.mocked(me).mockResolvedValue({ roles } as unknown as UserResponse)

describe.each(actions)('$name', ({ run, useCase }) => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(amazon.asin).mockResolvedValue({
      result: [
        {
          authors: [{ author: 'Jane Doe' }],
          main_image: 'https://example.com/book.jpg',
          title: book.title,
        },
      ],
    } as never)
  })

  it('should reject anonymous users', async () => {
    vi.mocked(me).mockResolvedValue(undefined)

    expect((await run()).success).toBe(false)
    expect(useCase.with).not.toHaveBeenCalled()
  })

  it('should reject members', async () => {
    withRoles(['ROLE_USER', 'ROLE_MEMBER'])

    expect((await run()).success).toBe(false)
    expect(useCase.with).not.toHaveBeenCalled()
  })

  it('should allow admins', async () => {
    withRoles(['ROLE_USER', 'ROLE_ADMIN'])

    expect((await run()).success).toBe(true)
    expect(useCase.with).toHaveBeenCalledOnce()
  })
})

const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1])
const withCover = (data: BlobPart) => ({
  ...book,
  cover: new File([data], 'cover.png'),
})
const coverActions = [
  { name: 'createBook', run: createBook },
  { name: 'editBook', run: editBook },
]

describe.each(coverActions)('$name with a cover', ({ run }) => {
  beforeEach(() => {
    vi.clearAllMocks()
    withRoles(['ROLE_USER', 'ROLE_ADMIN'])
  })

  it('should store the cover', async () => {
    const result = await run(
      FormResponse.initialState(book),
      formData(withCover(png)),
    )

    expect(result.success).toBe(true)
    expect(container.setBookCover.with).toHaveBeenCalledOnce()
  })

  it('should keep the cover when no file is chosen', async () => {
    const result = await run(
      FormResponse.initialState(book),
      formData({ ...book, cover: new File([], '') }),
    )

    expect(result.success).toBe(true)
    expect(container.setBookCover.with).not.toHaveBeenCalled()
  })

  it('should reject files that are not images', async () => {
    const result = await run(
      FormResponse.initialState(book),
      formData(withCover('<html></html>')),
    )

    expect(result.success).toBe(false)
    expect(!result.success && result.errors[0]?.message).toBe(
      'La portada debe ser una imagen JPEG, PNG o WebP.',
    )
    expect(container.createBook.with).not.toHaveBeenCalled()
    expect(container.editBook.with).not.toHaveBeenCalled()
    expect(container.setBookCover.with).not.toHaveBeenCalled()
  })

  it('should reject images that are too large', async () => {
    const big = new Uint8Array(Cover.MAX_BYTES + 1)
    big.set(png)

    const result = await run(
      FormResponse.initialState(book),
      formData(withCover(big)),
    )

    expect(!result.success && result.errors[0]?.message).toBe(
      'La portada es demasiado grande.',
    )
    expect(container.setBookCover.with).not.toHaveBeenCalled()
  })

  it('should not let members upload covers', async () => {
    withRoles(['ROLE_USER', 'ROLE_MEMBER'])

    const result = await run(
      FormResponse.initialState(book),
      formData(withCover(png)),
    )

    expect(result.success).toBe(false)
    expect(container.setBookCover.with).not.toHaveBeenCalled()
  })
})
