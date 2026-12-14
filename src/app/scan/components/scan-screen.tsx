'use client'

import { Button, Card } from '@heroui/react'
import { useCallback, useState, useTransition } from 'react'

import { BarcodeScanner } from '@/app/scan/components/barcode-scanner'
import { ScanResult } from '@/app/scan/components/scan-result'
import { InputForm } from '@/components/form/input-form'
import {
  type ScanResolution,
  scanBook,
} from '@/core/book/infrastructure/actions/scan-book'
import { FormResponse } from '@/lib/zod/form-response'

export function ScanScreen() {
  const [resolution, setResolution] = useState<ScanResolution>()
  const [isPending, startTransition] = useTransition()

  const restart = useCallback(() => setResolution(undefined), [])

  function resolve(code: string) {
    startTransition(async () => {
      setResolution(await scanBook(code))
    })
  }

  if (resolution && resolution.kind !== 'invalid') {
    return <ScanResult onRestart={restart} resolution={resolution} />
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
        <BarcodeScanner onCode={resolve} />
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
