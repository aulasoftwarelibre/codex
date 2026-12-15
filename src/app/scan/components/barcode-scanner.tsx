'use client'

import { BrowserMultiFormatReader } from '@zxing/browser'
import { BarcodeFormat, DecodeHintType } from '@zxing/library'
import { useEffect, useRef, useState } from 'react'

import { CameraPicker, CameraView } from '@/components/ui/camera'
import type { FieldOption } from '@/components/ui/fields'
import { Isbn } from '@/core/common/domain/value-objects/isbn'

interface BarcodeScannerProperties {
  onCode: (isbn: string) => void
  /** A result is shown: the picture stops and codes are ignored. */
  paused?: boolean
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

async function listCameras(): Promise<FieldOption[]> {
  const devices = (await navigator.mediaDevices.enumerateDevices?.()) ?? []

  return devices
    .filter((device) => device.kind === 'videoinput')
    .map((device, index) => ({
      id: device.deviceId,
      label: device.label || `Cámara ${index + 1}`,
    }))
}

function cameraOf(video: HTMLVideoElement): string | undefined {
  const stream = video.srcObject as MediaStream | null

  return stream?.getVideoTracks?.()[0]?.getSettings().deviceId
}

export function BarcodeScanner({
  onCode,
  paused = false,
  searching,
}: BarcodeScannerProperties) {
  const video = useRef<HTMLVideoElement>(null)
  const callback = useRef(onCode)
  const frozen = !!searching || paused
  const isFrozen = useRef(frozen)
  const [error, setError] = useState<string>()
  const [live, setLive] = useState(false)
  const [cameras, setCameras] = useState<FieldOption[]>([])
  const [chosen, setChosen] = useState<string>()
  const [current, setCurrent] = useState<string>()

  callback.current = onCode
  isFrozen.current = frozen

  useEffect(() => {
    const element = video.current
    let stop: (() => void) | undefined
    let cancelled = false

    if (!element || !navigator.mediaDevices?.getUserMedia) {
      setError('La cámara no está disponible. Escribe el ISBN.')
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
          {
            video: chosen
              ? { deviceId: { exact: chosen } }
              : { facingMode: 'environment' },
          },
          element,
          (result) => {
            const isbn = result && toIsbn(result.getText())

            if (isbn && !cancelled && !isFrozen.current) callback.current(isbn)
          },
        )
        if (cancelled) {
          controls.stop()
          return
        }

        stop = () => controls.stop()
        setLive(true)
        // Their names are only known once the camera is allowed
        setCameras(await listCameras())
        setCurrent(cameraOf(element) ?? chosen)
      } catch {
        if (!cancelled) {
          setLive(false)
          setError('No se pudo acceder a la cámara. Escribe el ISBN.')
        }
      }
    }

    start(element)

    return () => {
      cancelled = true
      stop?.()
    }
  }, [chosen])

  useEffect(() => {
    const element = video.current
    if (!element?.srcObject) return

    if (frozen) element.pause()
    else element.play().catch(() => {})
  }, [frozen])

  function choose(id: string) {
    if (id === current) return

    setError(undefined)
    setCurrent(id)
    setChosen(id)
  }

  function switchCamera() {
    const index = cameras.findIndex((camera) => camera.id === current)
    const next = cameras[(index + 1) % cameras.length]

    if (next) choose(next.id)
  }

  return (
    <>
      <CameraView
        error={error}
        live={live && !error}
        onSwitch={cameras.length > 1 ? switchCamera : undefined}
        result={paused}
        searching={searching}
        videoRef={video}
      />
      {cameras.length > 0 && (
        <CameraPicker cameras={cameras} onChange={choose} selected={current} />
      )}
    </>
  )
}
