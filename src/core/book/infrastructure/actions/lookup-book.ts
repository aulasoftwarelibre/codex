'use server'

import { z } from 'zod'

import { IsbnSchema } from '@/core/book/infrastructure/actions/isbn-schema'
import { Isbn } from '@/core/common/domain/value-objects/isbn'
import { isAdmin } from '@/lib/auth/is-admin'
import { container } from '@/lib/container'
import { FormResponse } from '@/lib/zod/form-response'

export interface LookupBookForm {
  authors?: string
  bookId?: string
  coverUrl?: string
  isbn: string
  title?: string
  /** The ISBN belongs to a withdrawn book, which can be restored. */
  withdrawn?: boolean
}

export async function lookupBook(
  previousState: FormResponse<LookupBookForm>,
  formData: FormData,
): Promise<FormResponse<LookupBookForm>> {
  if (!(await isAdmin())) {
    return FormResponse.custom(
      ['general'],
      'No tienes permisos para realizar esta acción.',
      previousState.data,
    )
  }

  // `id`: the book being edited, which may already have this ISBN
  const result = z
    .object({ id: z.string().optional(), isbn: IsbnSchema })
    .safeParse(Object.fromEntries(formData))

  if (!result.success) {
    return FormResponse.withError(result.error, previousState.data)
  }

  const isbn = Isbn.create(result.data.isbn)

  const bookId = await container.findBookIdByIsbn.with(isbn.value)

  if (bookId && bookId !== result.data.id) {
    const book = await container.findBook.with(bookId)

    return FormResponse.success(
      {
        bookId,
        isbn: isbn.value,
        ...(book?.withdrawal ? { withdrawn: true } : {}),
      },
      'Este libro ya está registrado.',
    )
  }

  const found = await container.bookLookup.find(isbn)

  return FormResponse.success({
    authors: found.authors?.join(', ') ?? '',
    coverUrl: found.coverUrl ?? '',
    isbn: isbn.value,
    title: found.title ?? '',
  })
}
