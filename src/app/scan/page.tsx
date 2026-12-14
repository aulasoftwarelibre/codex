import type { Metadata } from 'next'

import { ScanScreen } from '@/app/scan/components/scan-screen'

export const metadata: Metadata = {
  description: 'Biblioteca del Aula de Software Libre',
  title: 'Escanear un libro | Codex',
}

export default function Page() {
  return (
    <main className="flex flex-col gap-6">
      <ScanScreen />
    </main>
  )
}
