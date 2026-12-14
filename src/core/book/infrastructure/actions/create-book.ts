'use server'

import { updateTag } from 'next/cache'
import { ulid } from 'ulid'
import { z } from 'zod'

import { CreateBookRequest } from '@/core/book/dto/requests/create-book.request'
import { SetBookCoverRequest } from '@/core/book/dto/requests/set-book-cover.request'
import { readCover } from '@/core/book/infrastructure/actions/read-cover'
import { isAdmin } from '@/lib/auth/is-admin'
import { container } from '@/lib/container'
import { FormResponse } from '@/lib/zod/form-response'

export interface CreateBookForm {
  authors: string
  id: string
  title: string
}

const CreateFormSchema = z.object({
  authors: z.string().min(3, 'Introduzca un nombre de autor válido.'),
  id: z.string(),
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

  await container.createBook.with(
    CreateBookRequest.with({
      ...result.data,
      authors: result.data.authors.split(', '),
      id,
    }),
  )

  if (cover.data) {
    await container.setBookCover.with(
      SetBookCoverRequest.with({ data: cover.data, id }),
    )
  }

  updateTag('books')

  return FormResponse.success(
    { ...result.data, id },
    'El libro ha sido creado.',
  )
}
