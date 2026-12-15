'use server'

import { updateTag } from 'next/cache'
import { z } from 'zod'

import { EditBookRequest } from '@/core/book/dto/requests/edit-book.request'
import { SetBookCoverRequest } from '@/core/book/dto/requests/set-book-cover.request'
import { OptionalIsbnSchema } from '@/core/book/infrastructure/actions/isbn-schema'
import { readCover } from '@/core/book/infrastructure/actions/read-cover'
import { DomainError } from '@/core/common/domain/errors/domain-error'
import { Isbn } from '@/core/common/domain/value-objects/isbn'
import { isAdmin } from '@/lib/auth/is-admin'
import { container } from '@/lib/container'
import { FormResponse } from '@/lib/zod/form-response'

export interface EditBookForm {
  authors: string
  coverUrl?: string
  id: string
  isbn?: string
  title: string
}

const EditFormSchema = z.object({
  authors: z.string().min(3, 'Introduzca un nombre de autor válido.'),
  coverUrl: z.string().optional(),
  id: z.string().min(1, 'Falta el identificar'),
  isbn: OptionalIsbnSchema,
  title: z.string().min(3, 'Introduzca un título válido.'),
})

export async function editBook(
  previousState: FormResponse<EditBookForm>,
  formData: FormData,
): Promise<FormResponse<EditBookForm>> {
  if (!(await isAdmin())) {
    return FormResponse.custom(
      ['general'],
      'No tienes permisos para realizar esta acción.',
      previousState.data,
    )
  }

  const result = EditFormSchema.safeParse(Object.fromEntries(formData))

  if (!result.success) {
    return FormResponse.withError(result.error, previousState.data)
  }

  const cover = await readCover(formData)

  if (!cover.success) {
    return FormResponse.custom(['cover'], cover.message, previousState.data)
  }

  const isbn = result.data.isbn
    ? Isbn.create(result.data.isbn).value
    : undefined
  const owner = isbn && (await container.findBookIdByIsbn.with(isbn))

  if (owner && owner !== result.data.id) {
    return FormResponse.custom(
      ['isbn'],
      'Ya existe otro libro con este ISBN.',
      previousState.data,
    )
  }

  try {
    await container.editBook.with(
      EditBookRequest.with({
        authors: result.data.authors.split(', '),
        id: result.data.id,
        isbn,
        title: result.data.title,
      }),
    )
  } catch (error) {
    const message =
      error instanceof DomainError && error.message !== 'invalid_id_format'
        ? error.message
        : 'No se ha podido actualizar el libro.'

    return FormResponse.custom(['general'], message, previousState.data)
  }

  const coverData =
    cover.data ??
    (result.data.coverUrl
      ? await container.bookLookup.fetchCover(result.data.coverUrl)
      : undefined)

  if (coverData) {
    await container.setBookCover.with(
      SetBookCoverRequest.with({ data: coverData, id: result.data.id }),
    )
  }

  updateTag('books')
  updateTag(`book-${previousState.data.id}`)

  return FormResponse.success(result.data, 'El libro ha sido actualizado.')
}
