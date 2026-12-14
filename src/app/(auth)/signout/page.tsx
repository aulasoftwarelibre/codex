import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { AuthCard } from '@/app/(auth)/components/auth-card'
import { AuthCardHeader } from '@/app/(auth)/components/auth-card-header'
import { SignOutForm } from '@/app/(auth)/components/sign-out-form'

import { auth } from '@/lib/auth/auth'

export const metadata: Metadata = {
  description: 'Biblioteca del Aula de Software Libre',
  title: 'Cerrar sesión | Codex',
}

export default async function Page() {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session) {
    return redirect('/')
  }

  return (
    <AuthCard>
      <AuthCardHeader title="Cerrar sesión en">
        <SignOutForm />
      </AuthCardHeader>
    </AuthCard>
  )
}
