import type { Metadata } from 'next'

import { ScanScreen } from '@/app/scan/components/scan-screen'
import { Heading, Muted } from '@/components/ui/text'

export const metadata: Metadata = {
  description: 'Biblioteca del Aula de Software Libre',
  title: 'Escanear un libro | Codex',
}

export default function Page() {
  return (
    <main className="flex flex-col gap-8 tablet:gap-7 phone:gap-6">
      <div className="phone:hidden">
        <Heading as="h1">Escanear</Heading>
        <Muted className="mt-2 max-w-[60ch]">
          Apunta al código de barras de la contraportada para pedir, devolver o
          añadir un libro. En el ordenador se usa la webcam.
        </Muted>
      </div>
      <ScanScreen />
    </main>
  )
}
