import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { Welcome } from '@/app/(auth)/components/welcome'

vi.mock('@/app/(auth)/actions/app-code-actions', () => ({
  createAppCode: vi.fn(),
}))
vi.mock('@/lib/auth/auth-client', () => ({
  authClient: { passkey: { addPasskey: vi.fn() } },
}))
const replace = vi.hoisted(() => vi.fn())
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }))
vi.mock('@/components/ui/notices', () => ({
  notifyError: vi.fn(),
  notifySuccess: vi.fn(),
}))

const MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15'
const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15'

function openOn(userAgent: string, touchPoints = 0) {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent)
  vi.spyOn(navigator, 'maxTouchPoints', 'get').mockReturnValue(touchPoints)
}

describe('Welcome', () => {
  beforeEach(() => {
    vi.stubGlobal('PublicKeyCredential', class {})
    localStorage.clear()
  })
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('keeps the invitation open on a Mac', async () => {
    openOn(MAC)

    await act(async () => render(<Welcome eligible />))

    expect(screen.getByRole('alertdialog')).toBeTruthy()
    expect(replace).not.toHaveBeenCalled()
  })

  it('goes on to the catalog on a Mac without an invitation', async () => {
    openOn(MAC)

    await act(async () => render(<Welcome eligible={false} />))

    expect(replace).toHaveBeenCalledWith('/')
  })

  it('offers the app code and the invitation on an iPhone', async () => {
    openOn(IPHONE, 5)

    await act(async () => render(<Welcome eligible />))

    expect(screen.getByRole('alertdialog')).toBeTruthy()
    expect(
      screen.getByRole('button', {
        hidden: true,
        name: 'Obtener un código para la app instalada',
      }),
    ).toBeTruthy()
    expect(replace).not.toHaveBeenCalled()
  })
})
