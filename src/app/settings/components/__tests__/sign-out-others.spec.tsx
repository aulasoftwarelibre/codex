import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { SignOutOthers } from '@/app/settings/components/sign-out-others'

const revokeOtherSessions = vi.hoisted(() => vi.fn())
vi.mock('@/lib/auth/auth-client', () => ({
  authClient: { revokeOtherSessions },
}))
const notices = vi.hoisted(() => ({
  notifyError: vi.fn(),
  notifySuccess: vi.fn(),
}))
vi.mock('@/components/ui/notices', () => notices)

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const open = async () => {
  const user = userEvent.setup()
  render(<SignOutOthers />)
  await user.click(
    screen.getByRole('button', {
      name: 'Cerrar sesión en los demás dispositivos',
    }),
  )
  return user
}

describe('SignOutOthers', () => {
  it('asks before ending anything', async () => {
    await open()

    expect(screen.getByRole('alertdialog')).toBeTruthy()
    expect(revokeOtherSessions).not.toHaveBeenCalled()
  })

  it('ends the other sessions once confirmed', async () => {
    revokeOtherSessions.mockResolvedValue({ data: { status: true } })
    const user = await open()

    await user.click(screen.getByRole('button', { name: 'Cerrar sesiones' }))

    await waitFor(() => expect(revokeOtherSessions).toHaveBeenCalledOnce())
    await waitFor(() => expect(notices.notifySuccess).toHaveBeenCalled())
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('does nothing when cancelled', async () => {
    const user = await open()

    await user.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(revokeOtherSessions).not.toHaveBeenCalled()
  })

  it('tells when it fails', async () => {
    revokeOtherSessions.mockResolvedValue({ error: { message: 'x' } })
    const user = await open()

    await user.click(screen.getByRole('button', { name: 'Cerrar sesiones' }))

    await waitFor(() => expect(notices.notifyError).toHaveBeenCalled())
    expect(notices.notifySuccess).not.toHaveBeenCalled()
  })
})
