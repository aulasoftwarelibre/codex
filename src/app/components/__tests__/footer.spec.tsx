import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'

import { Footer } from '@/app/components/footer'

afterEach(cleanup)

describe('Footer', () => {
  it('names who develops Codex', () => {
    render(<Footer />)

    expect(
      screen.getByRole('link', { name: 'Aula de Software Libre' }),
    ).toHaveProperty('href', 'https://uco.es/aulasoftwarelibre')
  })

  it('shows the same credits in «Acerca de»', async () => {
    render(<Footer />)

    await userEvent.click(screen.getByRole('button', { name: 'Acerca de' }))
    const dialog = screen.getByRole('dialog', { name: 'Acerca de Codex' })

    expect(
      within(dialog).getByRole('link', { name: 'Aula de Software Libre' }),
    ).toBeTruthy()
    expect(within(dialog).getByRole('img', { name: 'Logos' })).toBeTruthy()
  })

  it('closes «Acerca de»', async () => {
    render(<Footer />)

    await userEvent.click(screen.getByRole('button', { name: 'Acerca de' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }))

    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
