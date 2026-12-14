'use server'

import { updateTag } from 'next/cache'
import { z } from 'zod'

import { EditBookRequest } from '@/core/book/dto/requests/edit-book.request'
import { SetBookCoverRequest } from '@/core/book/dto/requests/set-book-cover.request'
import { readCover } from '@/core/book/infrastructure/actions/read-cover'
import { isAdmin } from '@/lib/auth/is-admin'
import { container } from '@/lib/container'
import { FormResponse } from '@/lib/zod/form-response'

export interface EditBookForm {
  authors: string
  id: string
  title: string
}

const EditFormSchema = z.object({
  authors: z.string().min(3, 'Introduzca un nombre de autor válido.'),
  id: z.string().min(1, 'Falta el identificar'),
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

  await container.editBook.with(
    EditBookRequest.with({
      ...result.data,
      authors: result.data.authors.split(', '),
    }),
  )

  if (cover.data) {
    await container.setBookCover.with(
      SetBookCoverRequest.with({ data: cover.data, id: result.data.id }),
    )
  }

  updateTag('books')
  updateTag(`book-${previousState.data.id}`)

  return FormResponse.success(result.data, 'El libro ha sido actualizado.')
}
