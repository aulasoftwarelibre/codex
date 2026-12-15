import type { Metadata } from 'next'

import { ScanScreen } from '@/app/scan/components/scan-screen'
import { Heading, Muted } from '@/components/ui/text'
import { isAdmin } from '@/lib/auth/is-admin'

export const metadata: Metadata = {
  description: 'Biblioteca del Aula de Software Libre',
  title: 'Escanear un libro | Codex',
}

interface PageProperties {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function Page({ searchParams }: PageProperties) {
  const { lend } = await searchParams
  const forLoan = lend === '1' && (await isAdmin())

  return (
    <main className="flex flex-col gap-8 tablet:gap-7 phone:gap-6">
      <div className="phone:hidden">
        <Heading as="h1">Escanear</Heading>
        <Muted className="mt-2 max-w-[60ch]">
          Apunta al código de barras de la contraportada para pedir, devolver o
          añadir un libro. En el ordenador se usa la webcam.
        </Muted>
      </div>
      <ScanScreen forLoan={forLoan} />
    </main>
  )
}
