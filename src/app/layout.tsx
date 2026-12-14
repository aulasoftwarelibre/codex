import './globals.css'

import type { Metadata } from 'next'
import { headers } from 'next/headers'
import type { ReactNode } from 'react'
import { Footer } from '@/app/components/footer'
import { Header } from '@/app/components/header'
import { UnauthorizedAlert } from '@/app/components/unauthorized-alert'
import { fontVariables } from '@/app/fonts'
import { Providers } from '@/app/providers'
import { findUser } from '@/core/user/infrastructure/actions/find-user'
import { auth } from '@/lib/auth/auth'

export const metadata: Metadata = {
  description: 'Biblioteca del Aula de Software Libre',
  title: 'Codex',
}

interface RootLayoutProperties {
  children: ReactNode
  modal: ReactNode
}

export default async function RootLayout({
  children,
  modal,
}: RootLayoutProperties) {
  const session = await auth.api.getSession({
    headers: await headers(),
  })
  const user = await findUser(session?.user?.email || '')

  return (
    <html className={fontVariables} lang="en" suppressHydrationWarning>
      <body>
        <Providers>
          {modal}
          <Header user={user} />
          <div className="mt-4 flex min-h-[calc(100vh-185px)] flex-col">
            <UnauthorizedAlert user={user} />
            <div className="container mx-auto grow py-5">{children}</div>
          </div>
          <Footer />
        </Providers>
      </body>
    </html>
  )
}
