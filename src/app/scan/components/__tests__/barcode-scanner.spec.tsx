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

const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 7)'
const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15'

function stubCamera(
  mediaDevices: unknown,
  { permission = 'granted', userAgent = ANDROID } = {},
) {
  vi.stubGlobal('navigator', {
    mediaDevices,
    permissions: { query: vi.fn().mockResolvedValue({ state: permission }) },
    userAgent,
  })
}

function failWith(name: string) {
  decodeFromConstraints.mockRejectedValue(new DOMException('', name))
}

const message = async () => (await screen.findByRole('alert')).textContent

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
    localStorage.clear()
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

  it('should explain why before the phone asks for the first time', async () => {
    stubCamera({ getUserMedia: vi.fn() }, { permission: 'prompt' })
    await act(async () => render(<BarcodeScanner onCode={vi.fn()} />))

    expect(screen.getByText(/para leer el código de barras/)).toBeTruthy()
    expect(decodeFromConstraints).not.toHaveBeenCalled()

    await act(async () =>
      screen.getByRole('button', { name: 'Activar la cámara' }).click(),
    )
    expect(decodeFromConstraints).toHaveBeenCalledOnce()

    cleanup()
    await act(async () => render(<BarcodeScanner onCode={vi.fn()} />))
    expect(
      screen.queryByRole('button', { name: 'Activar la cámara' }),
    ).toBeNull()
    expect(decodeFromConstraints).toHaveBeenCalledTimes(2)
  })

  it('should not ask again for a camera denied before', async () => {
    stubCamera({ getUserMedia: vi.fn() }, { permission: 'denied' })

    render(<BarcodeScanner onCode={vi.fn()} />)

    expect(await message()).toContain('Has bloqueado la cámara')
    expect(decodeFromConstraints).not.toHaveBeenCalled()
  })

  it.each([
    [ANDROID, 'Configuración de sitios'],
    [IPHONE, 'Ajustes del sitio web'],
  ])(
    'should say how to allow a denied camera again on %s',
    async (userAgent, how) => {
      stubCamera({ getUserMedia: vi.fn() }, { userAgent })
      failWith('NotAllowedError')

      render(<BarcodeScanner onCode={vi.fn()} />)

      const text = await message()
      expect(text).toContain(how)
      expect(text).toContain('escribe el ISBN')
    },
  )

  it('should say when there is no camera', async () => {
    failWith('NotFoundError')

    render(<BarcodeScanner onCode={vi.fn()} />)

    expect(await message()).toContain('No hay ninguna cámara')
  })

  it('should offer to retry a camera another app is using', async () => {
    failWith('NotReadableError')
    render(<BarcodeScanner onCode={vi.fn()} />)
    expect(await message()).toContain('Otra app está usando la cámara')

    decodeFromConstraints.mockResolvedValue(controls)
    await act(async () =>
      screen.getByRole('button', { name: 'Reintentar' }).click(),
    )

    expect(decodeFromConstraints).toHaveBeenCalledTimes(2)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('should stop the camera in the background and resume on return', async () => {
    let state: DocumentVisibilityState = 'visible'
    vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => state)
    await act(async () => render(<BarcodeScanner onCode={vi.fn()} />))

    state = 'hidden'
    await act(async () => document.dispatchEvent(new Event('visibilitychange')))
    expect(controls.stop).toHaveBeenCalledOnce()

    state = 'visible'
    await act(async () => document.dispatchEvent(new Event('visibilitychange')))
    expect(decodeFromConstraints).toHaveBeenCalledTimes(2)
  })

  it('should keep the picture frozen when the camera opens again', async () => {
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause')
    pause.mockReturnValue()
    let state: DocumentVisibilityState = 'visible'
    vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => state)
    await act(async () => render(<BarcodeScanner onCode={vi.fn()} paused />))

    state = 'hidden'
    await act(async () => document.dispatchEvent(new Event('visibilitychange')))
    pause.mockClear()
    state = 'visible'
    await act(async () => document.dispatchEvent(new Event('visibilitychange')))

    expect(decodeFromConstraints).toHaveBeenCalledTimes(2)
    expect(pause).toHaveBeenCalled()
    pause.mockRestore()
  })

  it('should remember the chosen camera', async () => {
    stubCameras()
    await act(async () => render(<BarcodeScanner onCode={vi.fn()} />))
    await act(async () =>
      screen.getByRole('button', { name: 'Cambiar cámara' }).click(),
    )
    cleanup()
    decodeFromConstraints.mockClear()

    await act(async () => render(<BarcodeScanner onCode={vi.fn()} />))

    expect(openedWith()).toEqual([{ video: { deviceId: { exact: 'front' } } }])
  })

  it('should use the rear camera when the one remembered is gone', async () => {
    stubCameras()
    await act(async () => render(<BarcodeScanner onCode={vi.fn()} />))
    await act(async () =>
      screen.getByRole('button', { name: 'Cambiar cámara' }).click(),
    )
    cleanup()
    decodeFromConstraints.mockClear()
    decodeFromConstraints.mockImplementation(async (constraints) => {
      if (constraints.video.deviceId) {
        throw new DOMException('', 'OverconstrainedError')
      }
      return controls
    })

    await act(async () => render(<BarcodeScanner onCode={vi.fn()} />))

    expect(openedWith()).toEqual([
      { video: { deviceId: { exact: 'front' } } },
      { video: { facingMode: 'environment' } },
    ])
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('should tell iPhone users once how to stop being asked', async () => {
    stubCamera({ getUserMedia: vi.fn() }, { userAgent: IPHONE })
    await act(async () => render(<BarcodeScanner onCode={vi.fn()} />))
    expect(screen.getByText(/Ajustes › Apps › Safari › Cámara/)).toBeTruthy()

    cleanup()
    await act(async () => render(<BarcodeScanner onCode={vi.fn()} />))

    expect(screen.queryByText(/Ajustes › Apps › Safari › Cámara/)).toBeNull()
  })

  it('should not give that advice outside an iPhone', async () => {
    await act(async () => render(<BarcodeScanner onCode={vi.fn()} />))

    expect(screen.queryByText(/Ajustes › Apps › Safari › Cámara/)).toBeNull()
  })
})
