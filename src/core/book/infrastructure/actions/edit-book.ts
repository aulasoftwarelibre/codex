'use server'

import { updateTag } from 'next/cache'
import { z } from 'zod'

import { EditBookRequest } from '@/core/book/dto/requests/edit-book.request'
import { isAdmin } from '@/lib/auth/is-admin'
import { container } from '@/lib/container'
import { FormResponse } from '@/lib/zod/form-response'

export interface EditBookForm {
  authors: string
  id: string
  image: string
  title: string
}

const EditFormSchema = z.object({
  authors: z.string().min(3, 'Introduzca un nombre de autor válido.'),
  id: z.string().min(1, 'Falta el identificar'),
  image: z.string().url('Se debe indicar una URL válida.'),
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

  await container.editBook.with(
    EditBookRequest.with({
      ...result.data,
      authors: result.data.authors.split(', '),
    }),
  )

  updateTag('books')
  updateTag(`book-${previousState.data.id}`)

  return FormResponse.success(result.data, 'El libro ha sido actualizado.')
}
