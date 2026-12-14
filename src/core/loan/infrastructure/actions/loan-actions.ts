'use server'

import { updateTag } from 'next/cache'
import { z } from 'zod'

import { LoanBookRequest } from '@/core/book/dto/requests/loan-book.request'
import { ReturnBookRequest } from '@/core/book/dto/requests/return-book.request'
import { DomainError } from '@/core/common/domain/errors/domain-error'
import { me } from '@/core/user/infrastructure/actions/me'
import { container } from '@/lib/container'
import { FormResponse } from '@/lib/zod/form-response'

export interface LoanActionForm {
  action: string
  bookId: string
}

const LoanActionSchema = z.object({
  action: z.enum(['loan', 'return']),
  bookId: z.string().min(1),
})

export async function loanAction(
  previousState: FormResponse<LoanActionForm>,
  formData: FormData,
): Promise<FormResponse<LoanActionForm>> {
  const user = await me()

  if (!user?.id) {
    return FormResponse.custom(
      ['general'],
      'Error en la sesión del usuario',
      previousState.data,
    )
  }

  const result = LoanActionSchema.safeParse(Object.fromEntries(formData))

  if (!result.success) {
    return FormResponse.withError(result.error, previousState.data)
  }

  const { action, bookId } = result.data

  switch (action) {
    case 'loan': {
      if (!user.roles.includes('ROLE_MEMBER')) {
        return FormResponse.custom(
          ['general'],
          'Solo los socios pueden pedir libros prestados.',
          previousState.data,
        )
      }

      return loanBookAction(bookId, user.id, previousState)
    }
    case 'return': {
      return returnBookAction(
        bookId,
        user.id,
        user.roles.includes('ROLE_ADMIN'),
        previousState,
      )
    }
    default: {
      return FormResponse.custom(
        ['action'],
        'La acción no es válida',
        previousState.data,
      )
    }
  }
}

function userMessage(error: unknown, fallback: string) {
  return error instanceof DomainError && error.message !== 'invalid_id_format'
    ? error.message
    : fallback
}

async function loanBookAction(
  bookId: string,
  userId: string,
  previousState: FormResponse<LoanActionForm>,
) {
  try {
    await container.loanBook.with(
      LoanBookRequest.with({
        bookId,
        userId,
      }),
    )
    updateTag('books')
    return FormResponse.success(
      previousState.data,
      'Libro marcado como prestado.',
    )
  } catch (error) {
    return FormResponse.custom(
      ['general'],
      userMessage(error, 'El libro ya no está disponible.'),
      previousState.data,
    )
  }
}

async function returnBookAction(
  bookId: string,
  userId: string,
  isAdmin: boolean,
  previousState: FormResponse<LoanActionForm>,
) {
  try {
    await container.returnBook.with(
      ReturnBookRequest.with({ bookId, isAdmin, userId }),
    )

    updateTag('books')
    return FormResponse.success(
      previousState.data,
      'Libro marcado como devuelto.',
    )
  } catch (error) {
    return FormResponse.custom(
      ['general'],
      userMessage(error, 'No se ha podido devolver el libro.'),
      previousState.data,
    )
  }
}
