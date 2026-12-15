'use server'

import { updateTag } from 'next/cache'
import { z } from 'zod'

import { me } from '@/core/user/infrastructure/actions/me'
import { container } from '@/lib/container'
import { FormResponse } from '@/lib/zod/form-response'

export interface EditUserForm {
  email: string
  id: string
  isAdmin: boolean
  isMember: boolean
  name: string
}

const EditUserSchema = z.object({
  email: z.string().trim().toLowerCase().email('Escribe un correo válido.'),
  id: z.string().min(1),
  isAdmin: z.boolean(),
  isMember: z.boolean(),
  name: z.string().trim().max(64),
})

/** Only for admins, checked here. */
export async function editUser(
  previousState: FormResponse<EditUserForm>,
  formData: FormData,
): Promise<FormResponse<EditUserForm>> {
  const typed: EditUserForm = {
    email: String(formData.get('email') ?? ''),
    id: String(formData.get('id') ?? ''),
    isAdmin: formData.has('isAdmin'),
    isMember: formData.has('isMember'),
    name: String(formData.get('name') ?? ''),
  }

  const user = await me()
  if (!user?.roles.includes('ROLE_ADMIN'))
    return FormResponse.custom(
      ['id'],
      'Solo un administrador puede cambiar usuarios.',
      previousState.data,
    )

  const result = EditUserSchema.safeParse(typed)
  if (!result.success) return FormResponse.withError(result.error, typed)

  const refusal = await container.editUser.with(result.data)
  if (refusal)
    return FormResponse.custom([refusal.field], refusal.message, typed)

  updateTag('users')
  updateTag('books')

  return FormResponse.success(result.data, 'Usuario actualizado.')
}
