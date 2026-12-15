'use server'

import { updateTag } from 'next/cache'
import { z } from 'zod'

import { me } from '@/core/user/infrastructure/actions/me'
import { container } from '@/lib/container'
import { FormResponse } from '@/lib/zod/form-response'

export interface RegisterUserForm {
  email: string
  isAdmin: boolean
  isMember: boolean
  name: string
}

const RegisterUserSchema = z.object({
  email: z.string().trim().toLowerCase().email('Escribe un correo válido.'),
  isAdmin: z.boolean(),
  isMember: z.boolean(),
  name: z.string().trim().max(64),
})

/** Only for admins, checked here. Sends no message. */
export async function registerUser(
  previousState: FormResponse<RegisterUserForm>,
  formData: FormData,
): Promise<FormResponse<RegisterUserForm>> {
  const typed: RegisterUserForm = {
    email: String(formData.get('email') ?? ''),
    isAdmin: formData.has('isAdmin'),
    isMember: formData.has('isMember'),
    name: String(formData.get('name') ?? ''),
  }

  const user = await me()
  if (!user?.roles.includes('ROLE_ADMIN'))
    return FormResponse.custom(
      ['email'],
      'Solo un administrador puede registrar usuarios.',
      previousState.data,
    )

  const result = RegisterUserSchema.safeParse(typed)
  if (!result.success) return FormResponse.withError(result.error, typed)

  const refusal = await container.registerUser.with(result.data)
  if (refusal)
    return FormResponse.custom([refusal.field], refusal.message, typed)

  updateTag('users')

  return FormResponse.success(result.data, 'Usuario registrado.')
}
