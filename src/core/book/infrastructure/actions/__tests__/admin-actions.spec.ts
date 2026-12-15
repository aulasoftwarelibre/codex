import { beforeEach, describe, expect, it, vi } from 'vitest'

import { Cover } from '@/core/book/domain/model/cover'
import { createBook } from '@/core/book/infrastructure/actions/create-book'
import { editBook } from '@/core/book/infrastructure/actions/edit-book'
import { lookupBook } from '@/core/book/infrastructure/actions/lookup-book'
import type { UserResponse } from '@/core/user/dto/responses/user.response'
import { me } from '@/core/user/infrastructure/actions/me'
import { container } from '@/lib/container'
import { FormResponse } from '@/lib/zod/form-response'

vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => ({ updateTag: vi.fn() }))
vi.mock('@/core/user/infrastructure/actions/me', () => ({ me: vi.fn() }))
vi.mock('@/lib/container', () => ({
  container: {
    bookLookup: { fetchCover: vi.fn(), find: vi.fn() },
    createBook: { with: vi.fn() },
    editBook: { with: vi.fn() },
    findBook: { with: vi.fn() },
    findBookIdByIsbn: { with: vi.fn() },
    setBookCover: { with: vi.fn() },
  },
}))

const book = {
  authors: 'Jane Doe',
  id: 'book-id',
  title: 'A book',
}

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
]

const withRoles = (roles: string[]) =>
  vi.mocked(me).mockResolvedValue({ roles } as unknown as UserResponse)

describe.each(actions)('$name', ({ run, useCase }) => {
  beforeEach(() => {
    vi.clearAllMocks()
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

const ISBN = '9780306406157'
const lookupState = FormResponse.initialState({ isbn: '' })
const typed = (isbn: string) => formData({ isbn })

describe('lookupBook', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    withRoles(['ROLE_USER', 'ROLE_ADMIN'])
  })

  it.each([
    ['anonymous users', undefined],
    ['members', ['ROLE_USER', 'ROLE_MEMBER']],
  ])('should reject %s', async (_name, roles) => {
    vi.mocked(me).mockResolvedValue(
      roles ? ({ roles } as unknown as UserResponse) : undefined,
    )

    const result = await lookupBook(lookupState, typed(ISBN))

    expect(result.success).toBe(false)
    expect(container.bookLookup.find).not.toHaveBeenCalled()
  })

  it('should reject an invalid ISBN', async () => {
    const result = await lookupBook(lookupState, typed('9780306406158'))

    expect(result.success).toBe(false)
    expect(container.bookLookup.find).not.toHaveBeenCalled()
  })

  it('should lead to the book when the ISBN is already registered', async () => {
    vi.mocked(container.findBookIdByIsbn.with).mockResolvedValue('book-id')

    const result = await lookupBook(lookupState, typed('0306406152'))

    expect(result.success && result.data.bookId).toBe('book-id')
    expect(container.findBookIdByIsbn.with).toHaveBeenCalledWith(ISBN)
    expect(container.bookLookup.find).not.toHaveBeenCalled()
  })

  it('should say when the ISBN belongs to a withdrawn book', async () => {
    vi.mocked(container.findBookIdByIsbn.with).mockResolvedValue('book-id')
    vi.mocked(container.findBook.with).mockResolvedValue({
      withdrawal: { at: new Date(), reason: 'LOST' },
    } as never)

    const result = await lookupBook(lookupState, typed(ISBN))

    expect(result.success && result.data).toEqual({
      bookId: 'book-id',
      isbn: ISBN,
      withdrawn: true,
    })
  })

  it('should return what was found for a new ISBN', async () => {
    vi.mocked(container.findBookIdByIsbn.with).mockResolvedValue(undefined)
    vi.mocked(container.bookLookup.find).mockResolvedValue({
      authors: ['Jane Doe', 'John Doe'],
      coverUrl: 'https://covers.openlibrary.org/b/id/1-L.jpg',
      title: 'A book',
    })

    const result = await lookupBook(lookupState, typed('978-0-306-40615-7'))

    expect(result.success && result.data).toEqual({
      authors: 'Jane Doe, John Doe',
      coverUrl: 'https://covers.openlibrary.org/b/id/1-L.jpg',
      isbn: ISBN,
      title: 'A book',
    })
  })

  it('should look up the ISBN of the book being edited', async () => {
    vi.mocked(container.findBookIdByIsbn.with).mockResolvedValue('book-id')
    vi.mocked(container.bookLookup.find).mockResolvedValue({ title: 'Found' })
    const data = typed(ISBN)
    data.append('id', 'book-id')

    const result = await lookupBook(lookupState, data)

    expect(result.success && result.data).toEqual({
      authors: '',
      coverUrl: '',
      isbn: ISBN,
      title: 'Found',
    })
  })

  it('should return just the ISBN when nothing is found', async () => {
    vi.mocked(container.findBookIdByIsbn.with).mockResolvedValue(undefined)
    vi.mocked(container.bookLookup.find).mockResolvedValue({})

    const result = await lookupBook(lookupState, typed(ISBN))

    expect(result.success && result.data).toEqual({
      authors: '',
      coverUrl: '',
      isbn: ISBN,
      title: '',
    })
  })
})

describe('createBook with an ISBN', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    withRoles(['ROLE_USER', 'ROLE_ADMIN'])
    vi.mocked(container.findBookIdByIsbn.with).mockResolvedValue(undefined)
  })

  const create = (values: Record<string, string | Blob>) =>
    createBook(
      FormResponse.initialState(book),
      formData({ ...book, ...values }),
    )

  it('should register the book with the normalised ISBN', async () => {
    const result = await create({ isbn: '0306406152' })

    expect(result.success).toBe(true)
    expect(container.createBook.with).toHaveBeenCalledWith(
      expect.objectContaining({ isbn: ISBN }),
    )
  })

  it('should register a book without ISBN', async () => {
    const result = await create({ isbn: '' })

    expect(result.success).toBe(true)
    expect(container.createBook.with).toHaveBeenCalledWith(
      expect.objectContaining({ isbn: undefined }),
    )
  })

  it('should reject an invalid ISBN', async () => {
    const result = await create({ isbn: '123' })

    expect(result.success).toBe(false)
    expect(container.createBook.with).not.toHaveBeenCalled()
  })

  it('should reject an ISBN that is already registered', async () => {
    vi.mocked(container.findBookIdByIsbn.with).mockResolvedValue('other')

    const result = await create({ isbn: ISBN })

    expect(result.success).toBe(false)
    expect(container.createBook.with).not.toHaveBeenCalled()
  })

  it('should store the cover found online', async () => {
    const url = 'https://covers.openlibrary.org/b/id/1-L.jpg'
    vi.mocked(container.bookLookup.fetchCover).mockResolvedValue(png)

    const result = await create({ coverUrl: url, isbn: ISBN })

    expect(result.success).toBe(true)
    expect(container.bookLookup.fetchCover).toHaveBeenCalledWith(url)
    expect(container.setBookCover.with).toHaveBeenCalledWith(
      expect.objectContaining({ data: png }),
    )
  })

  it('should register the book even if the online cover cannot be fetched', async () => {
    vi.mocked(container.bookLookup.fetchCover).mockResolvedValue(undefined)

    const result = await create({
      coverUrl: 'https://covers.openlibrary.org/b/id/1-L.jpg',
      isbn: ISBN,
    })

    expect(result.success).toBe(true)
    expect(container.setBookCover.with).not.toHaveBeenCalled()
  })

  it('should prefer an uploaded file to the online cover', async () => {
    const result = await create({
      coverUrl: 'https://covers.openlibrary.org/b/id/1-L.jpg',
      cover: new File([png], 'cover.png'),
      isbn: ISBN,
    })

    expect(result.success).toBe(true)
    expect(container.bookLookup.fetchCover).not.toHaveBeenCalled()
    expect(container.setBookCover.with).toHaveBeenCalledOnce()
  })
})

describe('editBook with an ISBN', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    withRoles(['ROLE_USER', 'ROLE_ADMIN'])
    vi.mocked(container.findBookIdByIsbn.with).mockResolvedValue(undefined)
  })

  const edit = (values: Record<string, string>) =>
    editBook(FormResponse.initialState(book), formData({ ...book, ...values }))

  it('should store the normalised ISBN', async () => {
    const result = await edit({ isbn: '0306406152' })

    expect(result.success).toBe(true)
    expect(container.editBook.with).toHaveBeenCalledWith(
      expect.objectContaining({ isbn: ISBN }),
    )
  })

  it('should remove the ISBN left empty', async () => {
    const result = await edit({ isbn: '' })

    expect(result.success).toBe(true)
    expect(container.editBook.with).toHaveBeenCalledWith(
      expect.objectContaining({ isbn: undefined }),
    )
  })

  it('should reject an invalid ISBN', async () => {
    const result = await edit({ isbn: '123' })

    expect(result.success).toBe(false)
    expect(container.editBook.with).not.toHaveBeenCalled()
  })

  it('should reject the ISBN of another book next to the field', async () => {
    vi.mocked(container.findBookIdByIsbn.with).mockResolvedValue('other')

    const result = await edit({ isbn: ISBN })

    expect(!result.success && result.errors).toEqual([
      expect.objectContaining({
        message: 'Ya existe otro libro con este ISBN.',
        path: ['isbn'],
      }),
    ])
    expect(container.editBook.with).not.toHaveBeenCalled()
  })

  it('should store the cover found online', async () => {
    const url = 'https://covers.openlibrary.org/b/id/1-L.jpg'
    vi.mocked(container.bookLookup.fetchCover).mockResolvedValue(png)

    const result = await edit({ coverUrl: url, isbn: ISBN })

    expect(result.success).toBe(true)
    expect(container.bookLookup.fetchCover).toHaveBeenCalledWith(url)
    expect(container.setBookCover.with).toHaveBeenCalledWith(
      expect.objectContaining({ data: png, id: book.id }),
    )
  })

  it('should keep the ISBN the book already has', async () => {
    vi.mocked(container.findBookIdByIsbn.with).mockResolvedValue(book.id)

    const result = await edit({ isbn: ISBN })

    expect(result.success).toBe(true)
    expect(container.editBook.with).toHaveBeenCalledOnce()
  })
})

describe('editBook when the book cannot be saved', () => {
  it('should say so instead of throwing', async () => {
    withRoles(['ROLE_USER', 'ROLE_ADMIN'])
    vi.mocked(container.editBook.with).mockRejectedValue(new Error('gone'))

    const result = await editBook(
      FormResponse.initialState(book),
      formData(book),
    )

    expect(result).toMatchObject({
      errors: [
        { message: 'No se ha podido actualizar el libro.', path: ['general'] },
      ],
      success: false,
    })
  })
})
