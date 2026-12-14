'use client'

import { RouterProvider } from '@heroui/react'
import { useRouter } from 'next/navigation'
import { ThemeProvider as NextThemesProvider } from 'next-themes'
import type { ReactNode } from 'react'
import { I18nProvider } from 'react-aria-components'
import { Toaster } from 'react-hot-toast'

export function Providers({ children }: { children: ReactNode }) {
  const router = useRouter()

  return (
    // Without it, what React Aria announces follows the browser's language
    <I18nProvider locale="es-ES">
      <RouterProvider navigate={router.push}>
        <NextThemesProvider attribute="class" defaultTheme="dark">
          <Toaster
            toastOptions={{
              style: {
                background: 'none',
                boxShadow: 'none',
              },
            }}
          />
          {children}
        </NextThemesProvider>
      </RouterProvider>
    </I18nProvider>
  )
}
