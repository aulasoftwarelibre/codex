'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import {
  clientOf,
  isBlocked,
  readAppCode,
  recordFailure,
} from '@/lib/auth/app-code'
import { auth } from '@/lib/auth/auth'
import { forwardAuthCookies } from '@/lib/auth/forward-cookies'
import { FormResponse } from '@/lib/zod/form-response'

export interface AppCodeForm {
  code: string
}

export async function createAppCode(): Promise<{
  code?: string
  error?: string
}> {
  try {
    const { token } = await auth.api.generateOneTimeToken({
      headers: await headers(),
    })

    return { code: token }
  } catch {
    return { error: 'No se ha podido crear el código. Vuelve a entrar.' }
  }
}

const refuse = (message: string) =>
  FormResponse.custom(['code'], message, { code: '' })

export async function signInWithCode(
  _previousState: FormResponse<AppCodeForm>,
  formData: FormData,
): Promise<FormResponse<AppCodeForm>> {
  const client = clientOf(await headers())

  if (await isBlocked(client)) {
    return refuse(
      'Demasiados intentos. Espera unos minutos y pide otro código.',
    )
  }

  const code = readAppCode(String(formData.get('code') ?? ''))

  try {
    if (!code) throw new Error('Not a code')

    const { headers: answer } = await auth.api.verifyOneTimeToken({
      body: { token: code },
      headers: await headers(),
      returnHeaders: true,
    })
    await forwardAuthCookies(answer)
  } catch {
    await recordFailure(client)

    return refuse('El código no es válido o ha caducado. Pide otro.')
  }

  // Otherwise the frame keeps showing nobody signed in
  revalidatePath('/', 'layout')
  redirect('/welcome?app')
}
