'use client'

import { BrowserMultiFormatReader } from '@zxing/browser'
import { BarcodeFormat, DecodeHintType } from '@zxing/library'
import { useEffect, useRef, useState } from 'react'

import { Isbn } from '@/core/common/domain/value-objects/isbn'

interface BarcodeScannerProperties {
  onCode: (isbn: string) => void
}

const HINTS = new Map([
  [DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13]],
])

function toIsbn(text: string): string | undefined {
  if (!/^97[89]\d{10}$/.test(text)) return undefined

  try {
    return Isbn.create(text).value
  } catch {
    return undefined
  }
}

export function BarcodeScanner({ onCode }: BarcodeScannerProperties) {
  const video = useRef<HTMLVideoElement>(null)
  const callback = useRef(onCode)
  const [error, setError] = useState<string>()

  callback.current = onCode

  useEffect(() => {
    const element = video.current
    let stop: (() => void) | undefined
    let cancelled = false

    if (!element || !navigator.mediaDevices?.getUserMedia) {
      setError('La cámara no está disponible. Escriba el ISBN.')
      return
    }

    new BrowserMultiFormatReader(HINTS)
      .decodeFromConstraints(
        { video: { facingMode: 'environment' } },
        element,
        (result, _error, controls) => {
          const isbn = result && toIsbn(result.getText())

          if (isbn) {
            controls.stop()
            callback.current(isbn)
          }
        },
      )
      .then((controls) => {
        if (cancelled) controls.stop()
        else stop = () => controls.stop()
      })
      .catch(() => {
        setError('No se pudo acceder a la cámara. Escriba el ISBN.')
      })

    return () => {
      cancelled = true
      stop?.()
    }
  }, [])

  return (
    <div className="flex flex-col gap-2">
      <video
        aria-label="Cámara"
        className="aspect-video w-full bg-black object-cover"
        muted
        playsInline
        ref={video}
      />
      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
