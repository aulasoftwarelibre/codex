import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { signInAction } from '@/app/(auth)/actions/sign-in-action'
import { SignIn } from '@/app/(auth)/components/sign-in'
import { FormResponse } from '@/lib/zod/form-response'

vi.mock('@/app/(auth)/actions/sign-in-action', () => ({
  signInAction: vi.fn(),
}))

const input = () => screen.getByPlaceholderText('Introduce tu email')

function send(email: string) {
  fireEvent.change(input(), { target: { value: email } })
  fireEvent.click(
    screen.getByRole('button', { name: 'Continuar con el email' }),
  )
}

describe('SignIn', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })
  afterEach(cleanup)

  it('says which address the link was sent to', async () => {
    vi.mocked(signInAction).mockResolvedValue(
      FormResponse.success({ email: 'lucia@uco.es' }),
    )
    render(<SignIn />)

    send('lucia@uco.es')

    await screen.findByRole('heading', { name: 'Verifica tu correo' })
    expect(screen.getByText('lucia@uco.es')).toBeTruthy()
    expect(screen.queryByPlaceholderText('Introduce tu email')).toBeNull()
  })

  it('goes back to the form, with the email to correct, from "Usar otro correo"', async () => {
    vi.mocked(signInAction).mockResolvedValue(
      FormResponse.success({ email: 'lucia@uco.es' }),
    )
    render(<SignIn />)
    send('lucia@uco.es')
    await screen.findByRole('heading', { name: 'Verifica tu correo' })

    fireEvent.click(screen.getByRole('button', { name: 'Usar otro correo' }))

    await waitFor(() =>
      expect((input() as HTMLInputElement).value).toBe('lucia@uco.es'),
    )
    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeTruthy()
  })

  it('reports an invalid email next to the field', async () => {
    vi.mocked(signInAction).mockResolvedValue({
      data: { email: 'nope' },
      errors: [
        {
          code: 'custom',
          message: 'Introduce un correo válido.',
          path: ['email'],
        },
      ],
      success: false,
    })
    render(<SignIn />)

    send('nope')

    await screen.findByText('Introduce un correo válido.')
    expect((input() as HTMLInputElement).value).toBe('nope')
  })

  it('offers to continue as a visitor', () => {
    render(<SignIn />)

    const link = screen.getByRole('link', {
      name: 'Seguir como visitante y ver el catálogo',
    })
    expect(link.getAttribute('href')).toBe('/')
  })
})
