import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  Button,
  IconButton,
  LinkButton,
  ReloadLink,
} from '@/components/ui/button'

afterEach(cleanup)

describe('Button', () => {
  it('acts when pressed', () => {
    const onPress = vi.fn()
    render(<Button onPress={onPress}>Devolver</Button>)

    fireEvent.click(screen.getByRole('button', { name: 'Devolver' }))

    expect(onPress).toHaveBeenCalledOnce()
  })

  it('does nothing when disabled', () => {
    const onPress = vi.fn()
    render(
      <Button isDisabled onPress={onPress}>
        Devolver
      </Button>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Devolver' }))

    expect(onPress).not.toHaveBeenCalled()
  })
})

describe('LinkButton', () => {
  it('is a link', () => {
    render(<LinkButton href="/scan">Escanear</LinkButton>)

    expect(
      screen.getByRole('link', { name: 'Escanear' }).getAttribute('href'),
    ).toBe('/scan')
  })
})

describe('IconButton', () => {
  it('is named by its label', () => {
    render(<IconButton icon="close" label="Cerrar" />)

    expect(screen.getByRole('button', { name: 'Cerrar' })).toBeTruthy()
  })
})

describe('ReloadLink', () => {
  it('loads the same address again, even without the page scripts', () => {
    render(<ReloadLink>Reintentar</ReloadLink>)

    const link = screen.getByText('Reintentar').closest('a')

    expect(link?.getAttribute('href')).toBe('')
  })
})
