import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { MyPasskeys } from '@/app/settings/components/my-passkeys'

const addPasskey = vi.hoisted(() => vi.fn())
const updatePasskey = vi.hoisted(() => vi.fn())
const deletePasskey = vi.hoisted(() => vi.fn())
vi.mock('@/lib/auth/auth-client', () => ({
  authClient: { passkey: { addPasskey, deletePasskey, updatePasskey } },
}))
const router = vi.hoisted(() => ({ refresh: vi.fn() }))
vi.mock('next/navigation', () => ({ useRouter: () => router }))
const notifySuccess = vi.hoisted(() => vi.fn())
vi.mock('@/components/ui/notices', () => ({
  notifyError: vi.fn(),
  notifySuccess,
}))

const ANDROID =
  'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'

const passkeys = [
  {
    createdAt: new Date('2026-03-03T10:00:00Z'),
    id: 'pk-1',
    lastUsedAt: new Date('2026-12-01T10:00:00Z'),
    name: 'Chrome en Android',
  },
  {
    createdAt: new Date('2026-11-20T10:00:00Z'),
    id: 'pk-2',
    lastUsedAt: null,
    name: 'Safari en Mac',
  },
]

const section = () => screen.queryByRole('region', { name: 'Llaves de acceso' })
const add = () => screen.getByRole('button', { name: 'Añadir llave' })

describe('MyPasskeys', () => {
  beforeEach(() => {
    vi.stubGlobal('PublicKeyCredential', class {})
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(ANDROID)
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('lists every passkey by name, with the date it was added', async () => {
    render(<MyPasskeys passkeys={passkeys} />)

    await waitFor(() => expect(section()).toBeTruthy())
    expect(screen.getByText('Chrome en Android')).toBeTruthy()
    expect(
      screen.getByText(
        'Añadida el 3 de marzo de 2026 · Último uso el 1 de diciembre de 2026',
      ),
    ).toBeTruthy()
    expect(screen.getByText('Safari en Mac')).toBeTruthy()
    expect(
      screen.getByText('Añadida el 20 de noviembre de 2026 · Nunca usada'),
    ).toBeTruthy()
  })

  it('says when there is none yet', async () => {
    render(<MyPasskeys passkeys={[]} />)

    expect(
      await screen.findByText('Aún no tienes ninguna llave de acceso.'),
    ).toBeTruthy()
  })

  it('adds one named after the device and browser, and shows it', async () => {
    addPasskey.mockResolvedValue({ data: { id: 'pk-3' }, error: null })
    render(<MyPasskeys passkeys={passkeys} />)
    await waitFor(() => expect(section()).toBeTruthy())

    await userEvent.click(add())

    await waitFor(() => expect(router.refresh).toHaveBeenCalled())
    expect(addPasskey).toHaveBeenCalledWith({ name: 'Chrome en Android' })
    expect(notifySuccess).toHaveBeenCalledWith('Llave de acceso añadida')
  })

  it('says so when the prompt is cancelled or fails', async () => {
    addPasskey.mockResolvedValue({
      data: null,
      error: {
        code: 'ERROR_CEREMONY_ABORTED',
        message: 'Registration cancelled',
      },
    })
    render(<MyPasskeys passkeys={passkeys} />)
    await waitFor(() => expect(section()).toBeTruthy())

    await userEvent.click(add())

    expect(
      await screen.findByText(
        'No se ha podido añadir la llave de acceso. Vuelve a intentarlo.',
      ),
    ).toBeTruthy()
    expect(router.refresh).not.toHaveBeenCalled()
  })

  it('asks to sign in again when the session is too old to add one', async () => {
    addPasskey.mockResolvedValue({
      data: null,
      error: { code: 'SESSION_NOT_FRESH', message: 'Session is not fresh' },
    })
    render(<MyPasskeys passkeys={passkeys} />)
    await waitFor(() => expect(section()).toBeTruthy())

    await userEvent.click(add())

    expect(
      await screen.findByText(
        'Para añadir una llave de acceso, cierra sesión y vuelve a entrar con el enlace por correo.',
      ),
    ).toBeTruthy()
  })

  it('shows nothing where the browser has no passkeys', () => {
    vi.unstubAllGlobals()
    render(<MyPasskeys passkeys={passkeys} />)

    expect(section()).toBeNull()
    expect(screen.queryByText('Chrome en Android')).toBeNull()
  })

  it('renames one and keeps the new name', async () => {
    updatePasskey.mockResolvedValue({ data: {}, error: null })
    render(<MyPasskeys passkeys={passkeys} />)
    await waitFor(() => expect(section()).toBeTruthy())

    await userEvent.click(
      screen.getByRole('button', { name: 'Renombrar Chrome en Android' }),
    )
    const field = screen.getByRole('textbox', { name: 'Nombre' })
    await userEvent.clear(field)
    await userEvent.type(field, 'Móvil')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() =>
      expect(updatePasskey).toHaveBeenCalledWith({ id: 'pk-1', name: 'Móvil' }),
    )
    await waitFor(() => expect(router.refresh).toHaveBeenCalled())
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('asks before removing one, and removes it once confirmed', async () => {
    deletePasskey.mockResolvedValue({ data: { status: true }, error: null })
    render(<MyPasskeys passkeys={passkeys} />)
    await waitFor(() => expect(section()).toBeTruthy())

    await userEvent.click(
      screen.getByRole('button', { name: 'Eliminar Safari en Mac' }),
    )
    expect(screen.getByRole('alertdialog')).toBeTruthy()
    expect(deletePasskey).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar' }))

    await waitFor(() =>
      expect(deletePasskey).toHaveBeenCalledWith({ id: 'pk-2' }),
    )
    await waitFor(() => expect(router.refresh).toHaveBeenCalled())
  })

  it('removes nothing when the confirmation is cancelled', async () => {
    render(<MyPasskeys passkeys={passkeys} />)
    await waitFor(() => expect(section()).toBeTruthy())

    await userEvent.click(
      screen.getByRole('button', { name: 'Eliminar Safari en Mac' }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(deletePasskey).not.toHaveBeenCalled()
  })

  it('says that removing one does not end any session', async () => {
    render(<MyPasskeys passkeys={passkeys} />)

    expect(
      await screen.findByText(/Eliminar una llave no cierra ninguna sesión/),
    ).toBeTruthy()
  })
})
