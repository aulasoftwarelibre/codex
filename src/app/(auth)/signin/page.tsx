import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { SignIn } from '@/app/(auth)/components/sign-in'

import { auth } from '@/lib/auth/auth'

export const metadata: Metadata = {
  description: 'Biblioteca del Aula de Software Libre',
  title: 'Iniciar sesión | Codex',
}

interface PageProperties {
  searchParams: Promise<{ error?: string }>
}

export default async function Page({ searchParams }: PageProperties) {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (session) {
    return redirect('/')
  }

  return (
    <SignIn
      linkFailed={!!(await searchParams).error}
      webmailUrl={process.env.WEBMAIL_URL}
    />
  )
}
