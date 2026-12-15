import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { BarcodeScanner } from '@/app/scan/components/barcode-scanner'

const decodeFromConstraints = vi.hoisted(() => vi.fn())
vi.mock('@zxing/browser', () => ({
  BrowserMultiFormatReader: class {
    decodeFromConstraints = decodeFromConstraints
  },
}))

const controls = { stop: vi.fn() }

function stubCamera(mediaDevices: unknown) {
  vi.stubGlobal('navigator', { mediaDevices })
}

function read(text: string) {
  const onResult = decodeFromConstraints.mock.calls[0]?.[2]
  act(() => onResult({ getText: () => text }, undefined, controls))
}

const CAMERAS = [
  { deviceId: 'front', kind: 'videoinput', label: 'Cámara frontal' },
  { deviceId: 'mic', kind: 'audioinput', label: 'Micrófono' },
  { deviceId: 'back', kind: 'videoinput', label: 'Cámara trasera' },
]

function stubCameras(devices = CAMERAS, using = 'back') {
  stubCamera({
    enumerateDevices: vi.fn().mockResolvedValue(devices),
    getUserMedia: vi.fn(),
  })
  decodeFromConstraints.mockImplementation(async (_constraints, element) => {
    const deviceId = _constraints.video.deviceId?.exact ?? using
    Object.defineProperty(element, 'srcObject', {
      configurable: true,
      value: { getVideoTracks: () => [{ getSettings: () => ({ deviceId }) }] },
    })
    return controls
  })
}

function openedWith() {
  return decodeFromConstraints.mock.calls.map(([constraints]) => constraints)
}

describe('BarcodeScanner', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    stubCamera({ getUserMedia: vi.fn() })
    decodeFromConstraints.mockResolvedValue(controls)
  })
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('should report an ISBN', async () => {
    const onCode = vi.fn()
    await act(async () => render(<BarcodeScanner onCode={onCode} />))

    read('9780306406157')

    expect(onCode).toHaveBeenCalledWith('9780306406157')
  })

  it.each([
    ['a price add-on', '51299'],
    ['another product', '8410076472885'],
    ['a wrong check digit', '9780306406158'],
  ])('should ignore %s', async (_name, code) => {
    const onCode = vi.fn()
    await act(async () => render(<BarcodeScanner onCode={onCode} />))

    read(code)

    expect(onCode).not.toHaveBeenCalled()
  })

  it('should keep the camera on until it is unmounted', async () => {
    let unmount = () => {}
    await act(async () => {
      unmount = render(<BarcodeScanner onCode={vi.fn()} />).unmount
    })

    read('9780306406157')
    expect(controls.stop).not.toHaveBeenCalled()

    unmount()
    expect(controls.stop).toHaveBeenCalledOnce()
  })

  it('should stop a camera that opens after unmounting', async () => {
    let open: (value: typeof controls) => void = () => {}
    decodeFromConstraints.mockReturnValue(
      new Promise((resolve) => {
        open = resolve
      }),
    )
    const onCode = vi.fn()
    let unmount = () => {}
    await act(async () => {
      unmount = render(<BarcodeScanner onCode={onCode} />).unmount
    })
    unmount()

    await act(async () => open(controls))
    read('9780306406157')

    expect(controls.stop).toHaveBeenCalled()
    expect(onCode).not.toHaveBeenCalled()
  })

  it('should open the camera once in Strict Mode', async () => {
    await act(async () =>
      render(
        <StrictMode>
          <BarcodeScanner onCode={vi.fn()} />
        </StrictMode>,
      ),
    )

    expect(decodeFromConstraints).toHaveBeenCalledOnce()
    expect(controls.stop).not.toHaveBeenCalled()
  })

  it('should freeze the picture only while searching', async () => {
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause')
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play')
    pause.mockReturnValue()
    play.mockResolvedValue()
    const onCode = vi.fn()
    const { rerender } = render(<BarcodeScanner onCode={onCode} />)
    Object.defineProperty(
      screen.getByLabelText('Imagen de la cámara'),
      'srcObject',
      {
        value: {},
      },
    )

    rerender(<BarcodeScanner onCode={onCode} searching="9780306406157" />)
    expect(screen.getByRole('status').textContent).toContain(
      'Buscando 9780306406157…',
    )
    expect(pause).toHaveBeenCalledOnce()
    expect(play).not.toHaveBeenCalled()

    rerender(<BarcodeScanner onCode={onCode} />)
    expect(screen.queryByRole('status')).toBeNull()
    expect(play).toHaveBeenCalledOnce()

    pause.mockRestore()
    play.mockRestore()
  })

  it('should list the cameras and open the one chosen', async () => {
    stubCameras()
    const user = userEvent.setup()
    await act(async () => render(<BarcodeScanner onCode={vi.fn()} />))

    const picker = await screen.findByRole('button', { name: /Cámara trasera/ })
    await user.click(picker)
    expect(
      screen.getAllByRole('option').map((option) => option.textContent),
    ).toEqual(['Cámara frontal', 'Cámara trasera'])
    await user.click(screen.getByRole('option', { name: 'Cámara frontal' }))

    expect(controls.stop).toHaveBeenCalledOnce()
    expect(openedWith()).toEqual([
      { video: { facingMode: 'environment' } },
      { video: { deviceId: { exact: 'front' } } },
    ])
  })

  it('should change to the next camera on phones', async () => {
    stubCameras()
    await act(async () => render(<BarcodeScanner onCode={vi.fn()} />))

    await act(async () =>
      screen.getByRole('button', { name: 'Cambiar cámara' }).click(),
    )

    expect(openedWith().at(-1)).toEqual({
      video: { deviceId: { exact: 'front' } },
    })
  })

  it('should not offer to change with a single camera', async () => {
    stubCameras([CAMERAS[0] as (typeof CAMERAS)[number]], 'front')
    await act(async () => render(<BarcodeScanner onCode={vi.fn()} />))

    expect(screen.getByText('Cámara activa')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Cambiar cámara' })).toBeNull()
  })

  it('should ignore codes while a result is shown', async () => {
    const onCode = vi.fn()
    const { rerender } = await act(async () =>
      render(<BarcodeScanner onCode={onCode} />),
    )

    rerender(<BarcodeScanner onCode={onCode} paused />)
    read('9780306406157')

    expect(onCode).not.toHaveBeenCalled()
  })

  it('should ask to type the ISBN without a camera', () => {
    stubCamera(undefined)

    render(<BarcodeScanner onCode={vi.fn()} />)

    expect(screen.getByRole('alert').textContent).toContain(
      'La cámara no está disponible. Escribe el ISBN.',
    )
  })

  it('should ask to type the ISBN when the camera is denied', async () => {
    decodeFromConstraints.mockRejectedValue(new Error('NotAllowedError'))

    render(<BarcodeScanner onCode={vi.fn()} />)

    expect((await screen.findByRole('alert')).textContent).toContain(
      'No se pudo acceder a la cámara. Escribe el ISBN.',
    )
  })
})
