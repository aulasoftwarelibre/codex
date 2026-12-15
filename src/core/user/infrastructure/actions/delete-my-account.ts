'use server'

import { updateTag } from 'next/cache'
import { z } from 'zod'

import type { DeleteUserForm } from '@/core/user/infrastructure/actions/delete-user'
import { me } from '@/core/user/infrastructure/actions/me'
import { container } from '@/lib/container'
import { FormResponse } from '@/lib/zod/form-response'

const DeleteMyAccountSchema = z.object({
  email: z.string().trim().min(1, 'Escribe tu correo para confirmar.'),
  id: z.string(),
})

/** Only the signed-in person's own account: the form never says whose. */
export async function deleteMyAccount(
  previousState: FormResponse<DeleteUserForm>,
  formData: FormData,
): Promise<FormResponse<DeleteUserForm>> {
  const typed: DeleteUserForm = {
    email: String(formData.get('email') ?? ''),
    id: previousState.data.id,
  }

  const user = await me()
  if (!user)
    return FormResponse.custom(
      ['id'],
      'Inicia sesión para eliminar tu cuenta.',
      typed,
    )

  const result = DeleteMyAccountSchema.safeParse(typed)
  if (!result.success) return FormResponse.withError(result.error, typed)

  const refusal = await container.deleteUser.with({
    email: result.data.email,
    id: user.id,
  })
  if (refusal)
    return FormResponse.custom([refusal.field], refusal.message, typed)

  updateTag('users')
  updateTag('books')
  updateTag(`role-for-${user.email}`)

  return FormResponse.success({ ...typed, id: user.id }, 'Cuenta eliminada.')
}
