import './globals.css'

import type { Metadata, Viewport } from 'next'
import { headers } from 'next/headers'
import { connection } from 'next/server'
import type { ReactNode } from 'react'
import { signOutAction } from '@/app/(auth)/actions/sign-out-action'
import { BottomBar } from '@/app/components/bottom-bar'
import { Footer } from '@/app/components/footer'
import { Header } from '@/app/components/header'
import { InstalledApp } from '@/app/components/installed-app'
import { UnauthorizedAlert } from '@/app/components/unauthorized-alert'
import { fontVariables } from '@/app/fonts'
import { Providers } from '@/app/providers'
import { SITE_OPEN_GRAPH } from '@/app/shared-metadata'
import { findMyLoans } from '@/core/loan/infrastructure/actions/find-my-loans'
import { findUser } from '@/core/user/infrastructure/actions/find-user'
import { auth } from '@/lib/auth/auth'
import { THEME_COLORS } from '@/lib/pwa/theme-colors'
import { gravatar } from '@/lib/utils/gravatar'

const DESCRIPTION = 'Biblioteca del Aula de Software Libre'

export async function generateMetadata(): Promise<Metadata> {
  // The image is built once for every environment: the domain is read at runtime
  await connection()
  const publicUrl = process.env.BETTER_AUTH_URL

  return {
    appleWebApp: { capable: true, statusBarStyle: 'default', title: 'Codex' },
    applicationName: 'Codex',
    description: DESCRIPTION,
    icons: {
      apple: '/icons/apple-180.png',
      icon: [
        { type: 'image/svg+xml', url: '/icons/favicon.svg' },
        { sizes: '32x32', type: 'image/png', url: '/icons/icon-32.png' },
      ],
    },
    metadataBase: publicUrl ? new URL(publicUrl) : undefined,
    openGraph: {
      ...SITE_OPEN_GRAPH,
      description: DESCRIPTION,
      images: { height: 630, url: '/images/share.png', width: 1200 },
      title: 'Codex',
      type: 'website',
    },
    title: 'Codex',
    twitter: { card: 'summary_large_image' },
  }
}

export const viewport: Viewport = {
  themeColor: [
    { color: THEME_COLORS.light, media: '(prefers-color-scheme: light)' },
    { color: THEME_COLORS.dark, media: '(prefers-color-scheme: dark)' },
  ],
  // The frame keeps clear of the notch and the gesture area by itself
  viewportFit: 'cover',
}

// The browser may offer to install before React is there to catch it
const CATCH_INSTALL = `addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__codexInstall=e})`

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
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: a constant of ours */}
        <script dangerouslySetInnerHTML={{ __html: CATCH_INSTALL }} />
      </head>
      <body>
        <Providers>
          <InstalledApp />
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
