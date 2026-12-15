import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createAppCode } from '@/app/(auth)/actions/app-code-actions'
import { AppCodeOffer } from '@/app/(auth)/components/app-code-offer'

vi.mock('@/app/(auth)/actions/app-code-actions', () => ({
  createAppCode: vi.fn(),
}))

const replace = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }))

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15'

function openOn(userAgent: string) {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent)
}

describe('AppCodeOffer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('goes on to the catalog outside an iPhone', async () => {
    openOn('Mozilla/5.0 (Linux; Android 15; Pixel 7)')

    await act(async () => render(<AppCodeOffer />))

    expect(replace).toHaveBeenCalledWith('/')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('creates the code on an iPhone only when asked', async () => {
    openOn(IPHONE)
    vi.mocked(createAppCode).mockResolvedValue({ code: '12345678' })
    await act(async () => render(<AppCodeOffer />))
    expect(replace).not.toHaveBeenCalled()
    expect(createAppCode).not.toHaveBeenCalled()

    await act(async () =>
      fireEvent.click(
        screen.getByRole('button', {
          name: 'Obtener un código para la app instalada',
        }),
      ),
    )

    expect(screen.getByText('1234 5678')).toBeTruthy()
    expect(screen.getByText(/No lo compartas/)).toBeTruthy()
  })

  it('says when the code could not be created', async () => {
    openOn(IPHONE)
    vi.mocked(createAppCode).mockResolvedValue({ error: 'Vuelve a entrar.' })
    await act(async () => render(<AppCodeOffer />))

    await act(async () =>
      fireEvent.click(
        screen.getByRole('button', {
          name: 'Obtener un código para la app instalada',
        }),
      ),
    )

    expect(screen.getByRole('alert').textContent).toContain('Vuelve a entrar.')
  })
})
