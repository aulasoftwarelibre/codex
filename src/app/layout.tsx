import './globals.css'

import type { Metadata } from 'next'
import { headers } from 'next/headers'
import type { ReactNode } from 'react'
import { signOutAction } from '@/app/(auth)/actions/sign-out-action'
import { BottomBar } from '@/app/components/bottom-bar'
import { Footer } from '@/app/components/footer'
import { Header } from '@/app/components/header'
import { UnauthorizedAlert } from '@/app/components/unauthorized-alert'
import { fontVariables } from '@/app/fonts'
import { Providers } from '@/app/providers'
import { findMyLoans } from '@/core/loan/infrastructure/actions/find-my-loans'
import { findUser } from '@/core/user/infrastructure/actions/find-user'
import { auth } from '@/lib/auth/auth'
import { gravatar } from '@/lib/utils/gravatar'

export const metadata: Metadata = {
  description: 'Biblioteca del Aula de Software Libre',
  title: 'Codex',
}

interface RootLayoutProperties {
  children: ReactNode
}

export default async function RootLayout({ children }: RootLayoutProperties) {
  const session = await auth.api.getSession({
    headers: await headers(),
  })
  const found = await findUser(session?.user?.email || '')
  const user = found && {
    ...found,
    image: found.image || gravatar(found.email),
  }

  const loans = user ? (await findMyLoans()).length : 0

  return (
    <html className={fontVariables} lang="es" suppressHydrationWarning>
      <body>
        <Providers>
          <div className="frame">
            <Header loans={loans} signOut={signOutAction} user={user} />
            <div className="frame-in">
              <div className="pg">
                <UnauthorizedAlert user={user} />
                {children}
              </div>
            </div>
            <Footer />
            <BottomBar user={user} />
          </div>
        </Providers>
      </body>
    </html>
  )
}
