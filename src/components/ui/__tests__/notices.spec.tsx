import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { Notices, notifyError, notifySuccess } from '@/components/ui/notices'

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  cleanup()
  // The queue lives as long as the page: empty it for the next test
  render(<Notices />)
  for (const close of screen.queryAllByRole('button', { name: 'Cerrar' })) {
    fireEvent.click(close)
  }
  cleanup()
  vi.useRealTimers()
})

function show(notify: () => void) {
  render(<Notices />)
  act(notify)
}

function wait(ms: number) {
  act(() => vi.advanceTimersByTime(ms))
}

function region() {
  return screen.getByRole('region')
}

describe('Notices', () => {
  it('closes by itself after about 4 seconds', () => {
    show(() => notifySuccess('Perfil actualizado'))
    expect(screen.getByText('Perfil actualizado')).toBeTruthy()

    wait(3000)
    expect(screen.queryByText('Perfil actualizado')).toBeTruthy()

    wait(1500)
    expect(screen.queryByText('Perfil actualizado')).toBeNull()
  })

  it('tells successes from errors', () => {
    show(() => {
      notifySuccess('Hecho')
      notifyError('Algo falló')
    })

    expect(screen.getByText('Hecho').closest('[data-kind]')).toHaveProperty(
      'dataset.kind',
      'success',
    )
    expect(
      screen.getByText('Algo falló').closest('[data-kind]'),
    ).toHaveProperty('dataset.kind', 'error')
  })

  it('closes by itself after being tapped', () => {
    show(() => notifySuccess('Tocado'))

    fireEvent.pointerDown(region(), { pointerType: 'touch' })
    act(() => region().focus())
    fireEvent.pointerUp(region(), { pointerType: 'touch' })
    wait(4500)

    expect(screen.queryByText('Tocado')).toBeNull()
  })

  it('closes by itself after a previous one was closed by hand', () => {
    show(() => {
      notifySuccess('Primero')
      notifySuccess('Segundo')
    })

    const close = within(
      screen.getByText('Primero').closest('[data-kind]') as HTMLElement,
    ).getByRole('button', { name: 'Cerrar' })
    fireEvent.pointerDown(close, { pointerType: 'touch' })
    act(() => close.focus())
    fireEvent.pointerUp(close, { pointerType: 'touch' })
    fireEvent.click(close)
    wait(100)
    expect(screen.queryByText('Primero')).toBeNull()

    wait(4500)

    expect(screen.queryByText('Segundo')).toBeNull()
  })

  it('waits while the mouse is over it', () => {
    show(() => notifySuccess('Quieto'))

    fireEvent.pointerEnter(region(), { pointerType: 'mouse' })
    wait(10000)
    expect(screen.queryByText('Quieto')).toBeTruthy()

    fireEvent.pointerLeave(region(), { pointerType: 'mouse' })
    wait(4500)
    expect(screen.queryByText('Quieto')).toBeNull()
  })

  it('waits while focused with the keyboard', () => {
    show(() => notifyError('Leyendo'))

    act(() => screen.getByRole('button', { name: 'Cerrar' }).focus())
    wait(10000)
    expect(screen.queryByText('Leyendo')).toBeTruthy()
  })

  it('closes with its button', () => {
    show(() => notifySuccess('Cerrar a mano'))

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
    wait(100)

    expect(screen.queryByText('Cerrar a mano')).toBeNull()
  })
})
