'use server'

import { updateTag } from 'next/cache'
import { z } from 'zod'

import { me } from '@/core/user/infrastructure/actions/me'
import { container } from '@/lib/container'
import { FormResponse } from '@/lib/zod/form-response'

export interface DeleteUserForm {
  /** Typed to confirm. */
  email: string
  id: string
}

const DeleteUserSchema = z.object({
  email: z.string().trim().min(1, 'Escribe su correo para confirmar.'),
  id: z.string().min(1),
})

/** Only for admins, checked here. */
export async function deleteUser(
  previousState: FormResponse<DeleteUserForm>,
  formData: FormData,
): Promise<FormResponse<DeleteUserForm>> {
  const typed: DeleteUserForm = {
    email: String(formData.get('email') ?? ''),
    id: String(formData.get('id') ?? ''),
  }

  const user = await me()
  if (!user?.roles.includes('ROLE_ADMIN'))
    return FormResponse.custom(
      ['id'],
      'Solo un administrador puede eliminar usuarios.',
      previousState.data,
    )

  const result = DeleteUserSchema.safeParse(typed)
  if (!result.success) return FormResponse.withError(result.error, typed)

  const refusal = await container.deleteUser.with(result.data)
  if (refusal)
    return FormResponse.custom([refusal.field], refusal.message, typed)

  // Their name leaves the loan history, and their reviews the scores
  updateTag('users')
  updateTag('books')

  return FormResponse.success(result.data, 'Usuario eliminado.')
}
