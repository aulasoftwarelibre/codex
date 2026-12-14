'use client'

import { Button, Card } from '@heroui/react'
import {
  useCallback,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from 'react'

import { BarcodeScanner } from '@/app/scan/components/barcode-scanner'
import { ScanResult } from '@/app/scan/components/scan-result'
import { InputForm } from '@/components/form/input-form'
import {
  type ScanResolution,
  scanBook,
} from '@/core/book/infrastructure/actions/scan-book'
import { FormResponse } from '@/lib/zod/form-response'

function resultKey(resolution: ScanResolution) {
  if ('book' in resolution) return resolution.book.id
  if ('prefill' in resolution) return resolution.prefill.isbn
  return resolution.kind
}

export function ScanScreen() {
  const [resolution, setResolution] = useState<ScanResolution>()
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
      setResolution(next)
    })
  }

  function scan(code: string) {
    // iOS has no vibration API
    if (!isLocked.current) navigator.vibrate?.(100)
    resolve(code)
  }

  if (resolution && resolution.kind !== 'invalid') {
    return (
      <ScanResult
        key={resultKey(resolution)}
        onRestart={restart}
        resolution={resolution}
      />
    )
  }

  const state =
    resolution?.kind === 'invalid'
      ? FormResponse.custom(['isbn'], 'El ISBN no es válido.', { isbn: '' })
      : FormResponse.initialState({ isbn: '' })

  return (
    <Card className="p-4">
      <Card.Header>
        <h1 className="text-2xl font-extrabold">Escanear un libro</h1>
      </Card.Header>
      <Card.Content className="flex flex-col gap-4">
        <BarcodeScanner onCode={scan} searching={searching} />
        <form
          action={(formData) => resolve(String(formData.get('isbn') ?? ''))}
          className="flex flex-col gap-4"
          data-testid="scan-isbn-form"
          noValidate
        >
          <InputForm label="ISBN" name="isbn" state={state} />
          <Button isPending={isPending} type="submit" variant="primary">
            Buscar
          </Button>
        </form>
      </Card.Content>
    </Card>
  )
}
