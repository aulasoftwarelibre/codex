'use client'

import { RouterProvider } from '@heroui/react'
import { useRouter } from 'next/navigation'
import { ThemeProvider as NextThemesProvider } from 'next-themes'
import type { ReactNode } from 'react'
import { Toaster } from 'react-hot-toast'

export function Providers({ children }: { children: ReactNode }) {
  const router = useRouter()

  return (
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
  )
}
