'use client'

import { Spinner } from '@heroui/react'
import { BrowserMultiFormatReader } from '@zxing/browser'
import { BarcodeFormat, DecodeHintType } from '@zxing/library'
import { useEffect, useRef, useState } from 'react'

import { Isbn } from '@/core/common/domain/value-objects/isbn'

interface BarcodeScannerProperties {
  onCode: (isbn: string) => void
  searching?: string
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

export function BarcodeScanner({
  onCode,
  searching,
}: BarcodeScannerProperties) {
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

    async function start(element: HTMLVideoElement) {
      // Strict Mode remounts on the same <video>: skip the start it discards
      await Promise.resolve()
      if (cancelled) return

      try {
        const controls = await new BrowserMultiFormatReader(
          HINTS,
        ).decodeFromConstraints(
          { video: { facingMode: 'environment' } },
          element,
          (result) => {
            const isbn = result && toIsbn(result.getText())

            if (isbn && !cancelled) callback.current(isbn)
          },
        )
        if (cancelled) controls.stop()
        else stop = () => controls.stop()
      } catch {
        setError('No se pudo acceder a la cámara. Escriba el ISBN.')
      }
    }

    start(element)

    return () => {
      cancelled = true
      stop?.()
    }
  }, [])

  useEffect(() => {
    const element = video.current
    if (!element?.srcObject) return

    if (searching) element.pause()
    else element.play().catch(() => {})
  }, [searching])

  return (
    <div className="flex flex-col gap-2">
      <div className="relative overflow-hidden rounded-xl">
        <video
          aria-label="Cámara"
          className="aspect-4/3 w-full bg-black object-cover sm:aspect-video"
          muted
          playsInline
          ref={video}
        />
        {!error && (
          <div
            aria-hidden="true"
            className={`absolute inset-x-[10%] inset-y-1/4 rounded-xl border-4 transition-colors ${searching ? 'border-success' : 'border-white/70'}`}
          >
            {!searching && (
              <div className="absolute inset-x-2 top-1/2 h-0.5 animate-[scan_2s_ease-in-out_infinite_alternate] bg-danger motion-reduce:animate-none" />
            )}
          </div>
        )}
        {searching && (
          <p
            className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 bg-black/70 p-2 text-sm text-white"
            role="status"
          >
            <Spinner aria-hidden="true" color="current" size="sm" />
            Buscando {searching}…
          </p>
        )}
      </div>
      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
