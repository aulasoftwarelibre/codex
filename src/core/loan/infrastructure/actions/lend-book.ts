'use server'

import { updateTag } from 'next/cache'
import { z } from 'zod'

import { LoanBookRequest } from '@/core/book/dto/requests/loan-book.request'
import { DomainError } from '@/core/common/domain/errors/domain-error'
import type {
  LendableBook,
  LendableMember,
} from '@/core/loan/dto/responses/lending.response'
import { isAdmin } from '@/lib/auth/is-admin'
import { container } from '@/lib/container'
import { FormResponse } from '@/lib/zod/form-response'

export interface LendBookForm {
  bookId: string
  userId: string
}

const LendBookSchema = z.object({
  bookId: z.string().min(1, 'Elige un libro.'),
  userId: z.string().min(1, 'Elige un socio.'),
})

/** Only for admins, checked here: the loan is for a member, not for the admin. */
export async function lendBook(
  _previousState: FormResponse<LendBookForm>,
  formData: FormData,
): Promise<FormResponse<LendBookForm>> {
  const typed: LendBookForm = {
    bookId: String(formData.get('bookId') ?? ''),
    userId: String(formData.get('userId') ?? ''),
  }

  if (!(await isAdmin())) {
    return FormResponse.custom(
      ['general'],
      'Solo un administrador puede registrar préstamos.',
      typed,
    )
  }

  const result = LendBookSchema.safeParse(typed)
  if (!result.success) return FormResponse.withError(result.error, typed)

  if (!(await container.findLending.isMember(result.data.userId))) {
    return FormResponse.custom(
      ['userId'],
      'Solo se puede prestar a un socio.',
      typed,
    )
  }

  try {
    await container.loanBook.with(LoanBookRequest.with(result.data))
  } catch (error) {
    const known =
      error instanceof DomainError && error.message !== 'invalid_id_format'

    return FormResponse.custom(
      ['bookId'],
      known ? error.message : 'El libro ya no está disponible.',
      typed,
    )
  }

  updateTag('books')

  return FormResponse.success(typed, 'Préstamo registrado.')
}

/** The books an admin can lend; nothing for anyone else. */
export async function findLendableBooks(
  query: string,
): Promise<LendableBook[]> {
  if (!(await isAdmin())) return []

  return container.findLending.books(query)
}

/** The book scanned or chosen, if it can still be lent. */
export async function findLendableBook(
  id: string,
): Promise<LendableBook | undefined> {
  if (!(await isAdmin())) return undefined

  return container.findLending.book(id)
}

export async function findLendableMembers(): Promise<LendableMember[]> {
  if (!(await isAdmin())) return []

  return container.findLending.members()
}
