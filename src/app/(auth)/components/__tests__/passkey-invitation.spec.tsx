import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { PasskeyInvitation } from '@/app/(auth)/components/passkey-invitation'

const addPasskey = vi.hoisted(() => vi.fn())
vi.mock('@/lib/auth/auth-client', () => ({
  authClient: { passkey: { addPasskey } },
}))
const router = vi.hoisted(() => ({ replace: vi.fn() }))
vi.mock('next/navigation', () => ({ useRouter: () => router }))
vi.mock('@/components/ui/notices', () => ({
  notifyError: vi.fn(),
  notifySuccess: vi.fn(),
}))

const KEY = 'codex.passkey-invitation-dismissed'
const DAY = 24 * 60 * 60 * 1000
const dialog = () => screen.queryByRole('alertdialog')

describe('PasskeyInvitation', () => {
  beforeEach(() => {
    vi.stubGlobal('PublicKeyCredential', class {})
    localStorage.clear()
  })
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
    vi.unstubAllGlobals()
  })

  it('invites the person to create a passkey', async () => {
    render(<PasskeyInvitation eligible then="/" />)

    expect(await screen.findByRole('alertdialog')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Crear llave' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Ahora no' })).toBeTruthy()
  })

  it('creates the passkey and goes on', async () => {
    addPasskey.mockResolvedValue({ error: null })
    render(<PasskeyInvitation eligible then="/" />)

    await userEvent.click(
      await screen.findByRole('button', { name: 'Crear llave' }),
    )

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'))
    expect(addPasskey).toHaveBeenCalledOnce()
  })

  it('stays open when the passkey cannot be created', async () => {
    addPasskey.mockResolvedValue({ error: { message: 'no' } })
    render(<PasskeyInvitation eligible then="/" />)

    await userEvent.click(
      await screen.findByRole('button', { name: 'Crear llave' }),
    )

    await waitFor(() => expect(addPasskey).toHaveBeenCalled())
    expect(dialog()).toBeTruthy()
    expect(router.replace).not.toHaveBeenCalled()
  })

  it('"Ahora no" is remembered on this device and goes on', async () => {
    render(<PasskeyInvitation eligible then="/" />)

    await userEvent.click(
      await screen.findByRole('button', { name: 'Ahora no' }),
    )

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'))
    expect(addPasskey).not.toHaveBeenCalled()
    expect(localStorage.getItem(KEY)).not.toBeNull()
  })

  it('stays quiet for 30 days after "Ahora no"', async () => {
    localStorage.setItem(KEY, String(Date.now() - 29 * DAY))

    render(<PasskeyInvitation eligible then="/" />)

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'))
    expect(dialog()).toBeNull()
  })

  it('asks again after 30 days', async () => {
    localStorage.setItem(KEY, String(Date.now() - 31 * DAY))

    render(<PasskeyInvitation eligible then="/" />)

    expect(await screen.findByRole('alertdialog')).toBeTruthy()
  })

  it('does not invite who may have no passkeys', async () => {
    render(<PasskeyInvitation eligible={false} then="/" />)

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'))
    expect(dialog()).toBeNull()
  })

  it('does not invite in a browser without passkeys', async () => {
    vi.unstubAllGlobals()
    Reflect.deleteProperty(window, 'PublicKeyCredential')

    render(<PasskeyInvitation eligible then="/" />)

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'))
    expect(dialog()).toBeNull()
  })

  it('without a page to go on to, just closes', async () => {
    render(<PasskeyInvitation eligible />)

    await userEvent.click(
      await screen.findByRole('button', { name: 'Ahora no' }),
    )

    await waitFor(() => expect(dialog()).toBeNull())
    expect(router.replace).not.toHaveBeenCalled()
  })
})
