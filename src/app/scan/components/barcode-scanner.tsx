'use client'

import { BrowserMultiFormatReader } from '@zxing/browser'
import { BarcodeFormat, DecodeHintType } from '@zxing/library'
import { useEffect, useRef, useState } from 'react'

import { CameraPicker, CameraView } from '@/components/ui/camera'
import type { FieldOption } from '@/components/ui/fields'
import { NoticeBox } from '@/components/ui/notice-box'
import { Isbn } from '@/core/common/domain/value-objects/isbn'
import { readCamera, saveCamera } from '@/lib/pwa/device-storage'
import { isIos } from '@/lib/pwa/platform'

interface BarcodeScannerProperties {
  onCode: (isbn: string) => void
  /** A result is shown: the picture stops and codes are ignored. */
  paused?: boolean
  searching?: string
}

type Problem = 'busy' | 'denied' | 'failed' | 'missing' | 'unsupported'

/** Before asking, while explaining why, or with the camera allowed to start. */
type Step = 'checking' | 'explaining' | 'allowed'

const HINTS = new Map([
  [DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13]],
])

function howToAllow(): string {
  if (isIos()) {
    return 'En Safari, toca «aA» › Ajustes del sitio web › Cámara › Permitir. En la app instalada, ve a Ajustes › Apps › Safari › Cámara.'
  }
  if (/Android/.test(navigator.userAgent ?? '')) {
    return 'En Chrome, ve a Ajustes › Configuración de sitios › Cámara y permite este sitio.'
  }

  return 'Pulsa el icono junto a la dirección de la página y permite la cámara.'
}

function messageFor(problem: Problem): string {
  switch (problem) {
    case 'busy':
      return 'Otra app está usando la cámara. Ciérrala y pulsa Reintentar, o escribe el ISBN.'
    case 'denied':
      return `Has bloqueado la cámara para Codex. ${howToAllow()} Mientras, escribe el ISBN.`
    case 'missing':
      return 'No hay ninguna cámara en este dispositivo. Escribe el ISBN.'
    case 'unsupported':
      return 'La cámara no está disponible. Escribe el ISBN.'
    default:
      return 'No se pudo acceder a la cámara. Escribe el ISBN.'
  }
}

function problemOf(error: unknown): Problem {
  switch ((error as { name?: string })?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'denied'
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'missing'
    case 'NotReadableError':
    case 'AbortError':
      return 'busy'
    default:
      return 'failed'
  }
}

async function permission(): Promise<PermissionState | undefined> {
  try {
    const status = await navigator.permissions?.query({
      name: 'camera' as PermissionName,
    })

    return status?.state
  } catch {
    // Firefox does not know the camera permission
    return undefined
  }
}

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

function useVisible(): boolean {
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const update = () => setVisible(document.visibilityState !== 'hidden')

    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])

  return visible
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
  const visible = useVisible()
  const [step, setStep] = useState<Step>('checking')
  const [problem, setProblem] = useState<Problem>()
  const [attempt, setAttempt] = useState(0)
  const [live, setLive] = useState(false)
  const [cameras, setCameras] = useState<FieldOption[]>([])
  const [chosen, setChosen] = useState<string | undefined>(
    () => readCamera().deviceId,
  )
  const [current, setCurrent] = useState<string>()
  const [advice, setAdvice] = useState(false)

  callback.current = onCode
  isFrozen.current = frozen

  // Only this screen asks for the camera, and only once it is open
  useEffect(() => {
    let cancelled = false

    if (!navigator.mediaDevices?.getUserMedia) {
      setProblem('unsupported')
      return
    }

    permission().then((state) => {
      if (cancelled) return

      if (state === 'denied') setProblem('denied')
      else if (state === 'granted' || readCamera().explained) {
        setStep('allowed')
      } else setStep('explaining')
    })

    return () => {
      cancelled = true
    }
  }, [])

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new attempt starts it again
  useEffect(() => {
    const element = video.current
    let stop: (() => void) | undefined
    let cancelled = false

    if (step !== 'allowed' || !visible || !element) return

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
        // zxing plays the new stream even while a result is shown
        if (isFrozen.current) element.pause()
        setProblem(undefined)
        setLive(true)
        // Their names are only known once the camera is allowed
        setCameras(await listCameras())
        setCurrent(cameraOf(element) ?? chosen)
        if (isIos() && !readCamera().iosAdvised) {
          saveCamera({ iosAdvised: true })
          setAdvice(true)
        }
      } catch (error) {
        if (cancelled) return

        const found = problemOf(error)
        setLive(false)
        // The camera remembered is no longer there: the rear one will do
        if (chosen && found === 'missing') {
          saveCamera({ deviceId: undefined })
          setChosen(undefined)
        } else setProblem(found)
      }
    }

    start(element)

    return () => {
      cancelled = true
      stop?.()
      setLive(false)
    }
  }, [chosen, step, visible, attempt])

  useEffect(() => {
    const element = video.current
    if (!element?.srcObject) return

    if (frozen) element.pause()
    else element.play().catch(() => {})
  }, [frozen])

  function allow() {
    saveCamera({ explained: true })
    setStep('allowed')
  }

  function retry() {
    setProblem(undefined)
    setAttempt((count) => count + 1)
  }

  function choose(id: string) {
    if (id === current) return

    setProblem(undefined)
    setCurrent(id)
    setChosen(id)
    saveCamera({ deviceId: id })
  }

  function switchCamera() {
    const index = cameras.findIndex((camera) => camera.id === current)
    const next = cameras[(index + 1) % cameras.length]

    if (next) choose(next.id)
  }

  const action =
    step === 'explaining'
      ? { label: 'Activar la cámara', onPress: allow }
      : problem === 'busy' || problem === 'failed'
        ? { label: 'Reintentar', onPress: retry }
        : undefined

  return (
    <>
      <CameraView
        action={action}
        error={problem && messageFor(problem)}
        live={live && !problem}
        notice={
          step === 'explaining' && !problem
            ? 'Codex usa la cámara solo en esta pantalla, para leer el código de barras de los libros. No guarda imágenes.'
            : undefined
        }
        onSwitch={cameras.length > 1 ? switchCamera : undefined}
        result={paused}
        searching={searching}
        videoRef={video}
      />
      {cameras.length > 0 && (
        <CameraPicker cameras={cameras} onChange={choose} selected={current} />
      )}
      {advice && (
        <NoticeBox>
          El iPhone puede volver a pedirte la cámara cada vez que abras Codex.
          Para permitirla siempre, ve a Ajustes › Apps › Safari › Cámara ›
          Permitir.
        </NoticeBox>
      )}
    </>
  )
}
