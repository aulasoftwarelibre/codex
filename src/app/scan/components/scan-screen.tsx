'use client'

import { useRouter } from 'next/navigation'
import {
  useCallback,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from 'react'

import { BarcodeScanner } from '@/app/scan/components/barcode-scanner'
import { ScanResult } from '@/app/scan/components/scan-result'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { TextField } from '@/components/ui/fields'
import { Form } from '@/components/ui/form'
import { StatusLabel } from '@/components/ui/status-label'
import { Heading, Muted } from '@/components/ui/text'
import {
  type ScanResolution,
  scanBook,
} from '@/core/book/infrastructure/actions/scan-book'
import { FormResponse } from '@/lib/zod/form-response'

function Waiting() {
  return (
    <Card className="flex flex-col gap-4 p-6">
      <Heading as="h2">Esperando un código…</Heading>
      <Muted>Al leerlo, Codex busca el libro y te ofrece lo que toca:</Muted>
      <ul className="flex flex-col gap-2.5">
        <li className="flex items-center gap-3">
          <StatusLabel tone="ok">Disponible</StatusLabel>pedirlo prestado
        </li>
        <li className="flex items-center gap-3">
          <StatusLabel tone="out">Prestado</StatusLabel>devolverlo
        </li>
        <li className="flex items-center gap-3">
          <StatusLabel>Nuevo</StatusLabel>añadirlo al catálogo
        </li>
      </ul>
    </Card>
  )
}

interface ScanScreenProperties {
  /** An admin is choosing the book of a loan: an available one goes back to the panel. */
  forLoan?: boolean
}

export function ScanScreen({ forLoan = false }: ScanScreenProperties) {
  const router = useRouter()
  const [resolution, setResolution] = useState<ScanResolution>()
  // Each answer starts its result afresh, even for the same book
  const [answer, setAnswer] = useState(0)
  const [isPending, startTransition] = useTransition()
  const [searching, setSearching] = useOptimistic<string | undefined>(undefined)

  // Held until the person restarts, so no other code can replace the result
  const isLocked = useRef(false)

  const restart = useCallback(() => {
    isLocked.current = false
    setResolution(undefined)
  }, [])

  function resolve(code: string) {
    if (isLocked.current) return
    isLocked.current = true

    startTransition(async () => {
      setSearching(code)
      const next = await scanBook(code)
      if (next.kind === 'invalid') isLocked.current = false
      if (forLoan && (next.kind === 'borrow' || next.kind === 'only-members')) {
        router.push(`/admin/loans?panel=new&book=${next.book.id}`)
        return
      }
      setResolution(next)
      setAnswer((count) => count + 1)
    })
  }

  function scan(code: string) {
    // iOS has no vibration API
    if (!isLocked.current) navigator.vibrate?.(100)
    resolve(code)
  }

  // Typing is a choice: it replaces the book shown, not one being looked up
  function type(code: string) {
    if (!isPending) isLocked.current = false
    resolve(code)
  }

  const shown = resolution?.kind === 'invalid' ? undefined : resolution
  const state =
    resolution?.kind === 'invalid'
      ? FormResponse.custom(
          ['isbn'],
          'El ISBN no es válido. Revisa que tenga 10 o 13 cifras.',
          { isbn: '' },
        )
      : FormResponse.initialState({ isbn: '' })

  return (
    <div className="flex flex-wrap items-start gap-x-8 gap-y-6">
      <section
        aria-label="Cámara"
        className="flex min-w-0 flex-[999_1_380px] flex-col gap-4"
      >
        <BarcodeScanner onCode={scan} paused={!!shown} searching={searching} />
      </section>
      <aside
        aria-live="polite"
        className="flex min-w-0 flex-[1_1_340px] flex-col gap-4"
      >
        {shown ? (
          <ScanResult key={answer} onRestart={restart} resolution={shown} />
        ) : (
          <Waiting />
        )}
        <Card className="px-5 py-4.5">
          <Form
            action={(formData) => type(String(formData.get('isbn') ?? ''))}
            aria-label="Buscar por ISBN"
          >
            <TextField
              action={
                <Button isPending={isPending} type="submit">
                  Buscar
                </Button>
              }
              className="gap-2.5"
              inputMode="numeric"
              label="¿No lo lee? Escribe el ISBN"
              name="isbn"
              placeholder="978…"
              state={state}
            />
          </Form>
        </Card>
      </aside>
    </div>
  )
}
