import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { Footer } from '@/app/components/footer'

afterEach(cleanup)

describe('Footer', () => {
  it('names who develops Codex', () => {
    render(<Footer />)

    expect(
      screen.getByRole('link', { name: 'Aula de Software Libre' }),
    ).toHaveProperty('href', 'https://uco.es/aulasoftwarelibre')
    expect(screen.getByRole('img', { name: 'Logos' })).toBeTruthy()
  })
})
