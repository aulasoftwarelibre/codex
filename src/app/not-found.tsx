import { LinkButton } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Heading, Muted } from '@/components/ui/text'

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-110">
      <Card className="flex flex-col items-start gap-4.5 p-8">
        <Heading as="h1" size="h1-sm">
          No lo encontramos
        </Heading>
        <Muted>
          Esta página no existe o el libro ya no está en el catálogo.
        </Muted>
        <LinkButton href="/">Volver al catálogo</LinkButton>
      </Card>
    </main>
  )
}
