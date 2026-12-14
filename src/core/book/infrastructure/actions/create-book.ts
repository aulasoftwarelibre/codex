'use server'

import { updateTag } from 'next/cache'
import { ulid } from 'ulid'
import { z } from 'zod'

import { CreateBookRequest } from '@/core/book/dto/requests/create-book.request'
import { SetBookCoverRequest } from '@/core/book/dto/requests/set-book-cover.request'
import { OptionalIsbnSchema } from '@/core/book/infrastructure/actions/isbn-schema'
import { readCover } from '@/core/book/infrastructure/actions/read-cover'
import { Isbn } from '@/core/common/domain/value-objects/isbn'
import { isAdmin } from '@/lib/auth/is-admin'
import { container } from '@/lib/container'
import { FormResponse } from '@/lib/zod/form-response'

export interface CreateBookForm {
  authors: string
  coverUrl?: string
  id: string
  isbn?: string
  title: string
}

const CreateFormSchema = z.object({
  authors: z.string().min(3, 'Introduzca un nombre de autor válido.'),
  coverUrl: z.string().optional(),
  id: z.string(),
  isbn: OptionalIsbnSchema,
  title: z.string().min(3, 'Introduzca un título válido.'),
})

export async function createBook(
  previousState: FormResponse<CreateBookForm>,
  formData: FormData,
): Promise<FormResponse<CreateBookForm>> {
  if (!(await isAdmin())) {
    return FormResponse.custom(
      ['general'],
      'No tienes permisos para realizar esta acción.',
      previousState.data,
    )
  }

  const id = ulid()
  const result = CreateFormSchema.safeParse(Object.fromEntries(formData))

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

  if (isbn && (await container.findBookIdByIsbn.with(isbn))) {
    return FormResponse.custom(
      ['isbn'],
      'Ya existe un libro con este ISBN.',
      previousState.data,
    )
  }

  await container.createBook.with(
    CreateBookRequest.with({
      authors: result.data.authors.split(', '),
      id,
      isbn,
      title: result.data.title,
    }),
  )

  const coverData =
    cover.data ??
    (result.data.coverUrl
      ? await container.bookLookup.fetchCover(result.data.coverUrl)
      : undefined)

  if (coverData) {
    await container.setBookCover.with(
      SetBookCoverRequest.with({ data: coverData, id }),
    )
  }

  updateTag('books')

  return FormResponse.success(
    { ...result.data, id },
    'El libro ha sido creado.',
  )
}
