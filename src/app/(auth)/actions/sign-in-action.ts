'use server'

import { headers } from 'next/headers'
import { z } from 'zod'

import { auth } from '@/lib/auth/auth'
import { FormResponse } from '@/lib/zod/form-response'

export interface SignInForm {
  email?: string
}

const FormSchema = z.object({
  email: z
    .string()
    .email('Introduce un correo válido.')
    .regex(/@uco.es$/, 'Introduce un correo válido de la UCO'),
})

export async function signInAction(
  _previousState: FormResponse<SignInForm>,
  formData: FormData,
): Promise<FormResponse<SignInForm>> {
  const result = FormSchema.safeParse(Object.fromEntries(formData))

  if (!result.success) {
    return FormResponse.withError(result.error, {
      email: String(formData.get('email') ?? ''),
    })
  }

  await auth.api.signInMagicLink({
    headers: await headers(),
    body: {
      email: result.data.email,
      callbackURL: '/welcome',
      // A used or expired link comes back here with `?error=`
      errorCallbackURL: '/signin',
    },
  })

  return FormResponse.success({ email: result.data.email })
}
