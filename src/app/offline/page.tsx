import type { Metadata } from 'next'

import { Avatar } from '@/components/ui/avatar'
import { ReloadLink } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Heading, Muted } from '@/components/ui/text'

export const metadata: Metadata = {
  description: 'Biblioteca del Aula de Software Libre',
  title: 'Sin conexión | Codex',
}

/** What the service worker shows when a page cannot load. */
export default function Page() {
  return (
    <main className="flex flex-col items-center pt-6">
      <Card className="flex w-full max-w-110 flex-col items-start gap-4.5 p-8">
        <Avatar icon="alert" />
        <Heading as="h1" size="h1-sm">
          Sin conexión
        </Heading>
        <Muted>
          Codex necesita internet para funcionar. Comprueba la conexión y vuelve
          a intentarlo.
        </Muted>
        <ReloadLink>Reintentar</ReloadLink>
      </Card>
    </main>
  )
}
