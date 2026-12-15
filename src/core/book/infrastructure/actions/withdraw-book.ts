'use server'

import { updateTag } from 'next/cache'
import { z } from 'zod'

import { WithdrawBookRequest } from '@/core/book/dto/requests/withdraw-book.request'
import { DomainError } from '@/core/common/domain/errors/domain-error'
import { isAdmin } from '@/lib/auth/is-admin'
import { container } from '@/lib/container'
import { FormResponse } from '@/lib/zod/form-response'

export interface WithdrawBookForm {
  bookId: string
  note?: string
  reason: string
}

export interface RestoreBookForm {
  bookId: string
}

const FORBIDDEN = 'No tienes permisos para realizar esta acción.'

const WithdrawSchema = z.object({
  bookId: z.string().min(1),
  note: z.string().optional(),
  reason: z.enum(['LOST', 'DAMAGED', 'DONATED', 'OTHER'], {
    message: 'Elige un motivo.',
  }),
})

function failure<T>(error: unknown, data: T, fallback: string) {
  const message =
    error instanceof DomainError && error.message !== 'invalid_id_format'
      ? error.message
      : fallback

  return FormResponse.custom(['general'], message, data)
}

function refresh(bookId: string) {
  updateTag('books')
  updateTag(`book-${bookId}`)
}

export async function withdrawBook(
  previousState: FormResponse<WithdrawBookForm>,
  formData: FormData,
): Promise<FormResponse<WithdrawBookForm>> {
  if (!(await isAdmin())) {
    return FormResponse.custom(['general'], FORBIDDEN, previousState.data)
  }

  const result = WithdrawSchema.safeParse(Object.fromEntries(formData))

  if (!result.success) {
    return FormResponse.withError(result.error, previousState.data)
  }

  try {
    await container.withdrawBook.with(WithdrawBookRequest.with(result.data))
  } catch (error) {
    return failure(error, result.data, 'No se ha podido dar de baja el libro.')
  }

  refresh(result.data.bookId)

  return FormResponse.success(result.data, 'El libro se ha dado de baja.')
}

export async function returnAndWithdrawBook(
  previousState: FormResponse<WithdrawBookForm>,
  formData: FormData,
): Promise<FormResponse<WithdrawBookForm>> {
  if (!(await isAdmin())) {
    return FormResponse.custom(['general'], FORBIDDEN, previousState.data)
  }

  const result = WithdrawSchema.safeParse(Object.fromEntries(formData))

  if (!result.success) {
    return FormResponse.withError(result.error, previousState.data)
  }

  try {
    await container.returnAndWithdrawBook.with(
      WithdrawBookRequest.with(result.data),
    )
  } catch (error) {
    return failure(
      error,
      result.data,
      'No se ha podido devolver y dar de baja el libro.',
    )
  }

  refresh(result.data.bookId)

  return FormResponse.success(
    result.data,
    'El libro se ha devuelto y dado de baja.',
  )
}

export async function restoreBook(
  previousState: FormResponse<RestoreBookForm>,
  formData: FormData,
): Promise<FormResponse<RestoreBookForm>> {
  if (!(await isAdmin())) {
    return FormResponse.custom(['general'], FORBIDDEN, previousState.data)
  }

  const bookId = String(formData.get('bookId') ?? '')

  try {
    await container.restoreBook.with(bookId)
  } catch (error) {
    return failure(error, { bookId }, 'No se ha podido restaurar el libro.')
  }

  refresh(bookId)

  return FormResponse.success({ bookId }, 'El libro se ha restaurado.')
}
