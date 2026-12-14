import amazon from 'amazon-buddy'
import { beforeEach, describe, expect, it, vi } from 'vitest'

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
  container: { createBook: { with: vi.fn() }, editBook: { with: vi.fn() } },
}))

const book = {
  authors: 'Jane Doe',
  id: 'book-id',
  image: 'https://example.com/book.jpg',
  title: 'A book',
}
const asin = { asin: 'B000000000' }

function formData(values: Record<string, string>) {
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
          main_image: book.image,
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
