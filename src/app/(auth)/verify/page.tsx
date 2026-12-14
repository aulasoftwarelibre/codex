import { buttonVariants } from '@heroui/styles'
import type { Metadata } from 'next'
import { headers } from 'next/headers'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AuthCard } from '@/app/(auth)/components/auth-card'
import { AuthCardFooter } from '@/app/(auth)/components/auth-card-footer'
import { AuthCardHeader } from '@/app/(auth)/components/auth-card-header'

import { auth } from '@/lib/auth/auth'

export const metadata: Metadata = {
  description: 'Biblioteca del Aula de Software Libre',
  title: 'Verifica tu correo | Codex',
}

const WEBMAIL_URL = process.env.WEBMAIL_URL as string

export default async function Page() {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (session) {
    return redirect('/')
  }

  return (
    <AuthCard>
      <AuthCardHeader title="Iniciar sesión en">
        <p className="text-center text-3xl font-black">Verifica tu correo</p>
        <Link
          className={buttonVariants({
            className: 'w-full rounded-none',
            size: 'lg',
            variant: 'primary',
          })}
          href={WEBMAIL_URL}
          target="_blank"
        >
          Abrir UCOWebMail
        </Link>
      </AuthCardHeader>
      <AuthCardFooter>
        Se ha enviado un enlace de inicio de sesión a la dirección de correo
        electrónico que proporcionaste. Este enlace te permitirá acceder al
        proceso de inicio de sesión. Por favor, revisa tu bandeja de entrada y
        posiblemente también la carpeta de spam, en caso de que no encuentres el
        correo electrónico en la bandeja principal.
      </AuthCardFooter>
    </AuthCard>
  )
}
