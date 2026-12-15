import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { signInWithCode } from '@/app/(auth)/actions/app-code-actions'
import { signInAction } from '@/app/(auth)/actions/sign-in-action'
import { SignIn } from '@/app/(auth)/components/sign-in'
import { FormResponse } from '@/lib/zod/form-response'

vi.mock('@/app/(auth)/actions/sign-in-action', () => ({
  signInAction: vi.fn(),
}))

vi.mock('@/app/(auth)/actions/app-code-actions', () => ({
  signInWithCode: vi.fn(),
}))

const passkey = vi.hoisted(() => vi.fn())
vi.mock('@/lib/auth/auth-client', () => ({
  authClient: { signIn: { passkey } },
}))

const router = vi.hoisted(() => ({ refresh: vi.fn(), replace: vi.fn() }))
vi.mock('next/navigation', () => ({ useRouter: () => router }))

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15'

function openOn(userAgent: string, installed: boolean) {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent)
  Object.defineProperty(navigator, 'standalone', {
    configurable: true,
    value: installed,
  })
}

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
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    Reflect.deleteProperty(navigator, 'standalone')
    vi.unstubAllGlobals()
  })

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

  it('opens the webmail in a new tab once the link is sent', async () => {
    vi.mocked(signInAction).mockResolvedValue(
      FormResponse.success({ email: 'lucia@uco.es' }),
    )
    render(<SignIn webmailUrl="https://webmail.uco.test" />)

    send('lucia@uco.es')

    const webmail = await screen.findByRole('link', {
      name: 'Abrir UCOWebMail',
    })
    expect(webmail.getAttribute('href')).toBe('https://webmail.uco.test')
    expect(webmail.getAttribute('target')).toBe('_blank')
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

  it('signs in with the code in the app installed on an iPhone', async () => {
    openOn(IPHONE, true)
    vi.mocked(signInAction).mockResolvedValue(
      FormResponse.success({ email: 'lucia@uco.es' }),
    )
    vi.mocked(signInWithCode).mockResolvedValue(
      FormResponse.custom(['code'], 'El código no es válido o ha caducado.', {
        code: '',
      }),
    )
    render(<SignIn />)
    send('lucia@uco.es')
    await screen.findByRole('heading', { name: 'Verifica tu correo' })

    fireEvent.change(screen.getByLabelText('Código para la app instalada'), {
      target: { value: '1234 5678' },
    })
    fireEvent.click(
      screen.getByRole('button', { name: 'Entrar con el código' }),
    )

    await screen.findByText('El código no es válido o ha caducado.')
    const sent = vi.mocked(signInWithCode).mock.calls[0]?.[1] as FormData
    expect(sent.get('code')).toBe('1234 5678')
  })

  it.each([
    ['in Safari on an iPhone', IPHONE, false],
    ['in a computer', 'Mozilla/5.0 (X11; Linux x86_64)', false],
  ])('asks for no code %s', async (_name, userAgent, installed) => {
    openOn(userAgent, installed)
    vi.mocked(signInAction).mockResolvedValue(
      FormResponse.success({ email: 'lucia@uco.es' }),
    )
    render(<SignIn />)

    send('lucia@uco.es')

    await screen.findByRole('heading', { name: 'Verifica tu correo' })
    expect(screen.queryByLabelText('Código para la app instalada')).toBeNull()
  })

  describe('with a passkey', () => {
    const button = () =>
      screen.queryByRole('button', { name: 'Entrar con llave de acceso' })

    beforeEach(() => {
      vi.stubGlobal('PublicKeyCredential', class {})
    })

    it('signs in without typing the email, and goes in', async () => {
      passkey.mockResolvedValue({ data: {}, error: null })
      render(<SignIn />)

      fireEvent.click(
        await screen.findByRole('button', {
          name: 'Entrar con llave de acceso',
        }),
      )

      await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'))
      expect(passkey).toHaveBeenCalled()
      expect(signInAction).not.toHaveBeenCalled()
    })

    it('says so when the prompt is cancelled or fails, and keeps the email link', async () => {
      passkey.mockResolvedValue({
        data: null,
        error: { code: 'AUTH_CANCELLED', message: 'Auth cancelled' },
      })
      render(<SignIn />)

      fireEvent.click(
        await screen.findByRole('button', {
          name: 'Entrar con llave de acceso',
        }),
      )

      await screen.findByText(
        'No se ha podido entrar con la llave de acceso. Vuelve a intentarlo o usa el enlace por correo.',
      )
      expect(screen.queryByText('Auth cancelled')).toBeNull()
      expect(router.replace).not.toHaveBeenCalled()
      expect(input()).toBeTruthy()
      expect(
        screen.getByRole('button', { name: 'Continuar con el email' }),
      ).toBeTruthy()
    })

    describe('from the email field', () => {
      beforeEach(() => {
        vi.stubGlobal(
          'PublicKeyCredential',
          class {
            static isConditionalMediationAvailable = () => Promise.resolve(true)
          },
        )
      })

      it('offers the passkeys to the field and goes in when one is picked', async () => {
        passkey.mockResolvedValue({ data: {}, error: null })
        render(<SignIn />)

        await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'))
        expect(passkey).toHaveBeenCalledWith({ autoFill: true })
        expect(input().getAttribute('autocomplete')).toContain('webauthn')
      })

      it('says nothing when the offer is dismissed or replaced by the button', async () => {
        passkey.mockResolvedValue({
          data: null,
          error: { code: 'AUTH_CANCELLED', message: 'Auth cancelled' },
        })
        render(<SignIn />)

        await waitFor(() => expect(passkey).toHaveBeenCalled())
        expect(router.replace).not.toHaveBeenCalled()
        expect(
          screen.queryByText(/No se ha podido entrar con la llave/),
        ).toBeNull()
      })

      describe('and the button', () => {
        const ABORTED = {
          data: null,
          error: { code: 'ERROR_CEREMONY_ABORTED', message: 'aborted' },
        }
        const offers = () =>
          passkey.mock.calls.filter(([options]) => options?.autoFill).length
        let button: () => Promise<unknown>

        beforeEach(() => {
          // One ceremony at a time: each new one aborts the pending one
          let abortPending: (() => void) | undefined
          passkey.mockImplementation((options?: { autoFill?: boolean }) => {
            abortPending?.()
            abortPending = undefined
            if (!options?.autoFill) return button()
            return new Promise((resolve) => {
              abortPending = () => resolve(ABORTED)
            })
          })
        })

        it('offers the passkeys to the field again after the button is cancelled', async () => {
          let cancel = () => {}
          button = () =>
            new Promise((resolve) => {
              cancel = () =>
                resolve({
                  data: null,
                  error: { code: 'ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY' },
                })
            })
          render(<SignIn />)
          await waitFor(() => expect(offers()).toBe(1))

          fireEvent.click(
            screen.getByRole('button', { name: 'Entrar con llave de acceso' }),
          )
          await waitFor(() => expect(passkey).toHaveBeenCalledTimes(2))
          expect(offers()).toBe(1)
          cancel()

          await screen.findByText(/No se ha podido entrar con la llave/)
          await waitFor(() => expect(offers()).toBe(2))
        })

        it('is not stopped by an offer to the field that started late', async () => {
          button = vi
            .fn()
            .mockResolvedValueOnce(ABORTED)
            .mockResolvedValue({ data: {}, error: null })
          render(<SignIn />)
          await waitFor(() => expect(offers()).toBe(1))

          fireEvent.click(
            screen.getByRole('button', { name: 'Entrar con llave de acceso' }),
          )

          await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'))
          expect(
            screen.queryByText(/No se ha podido entrar con la llave/),
          ).toBeNull()
        })
      })

      it('still sends the link when an email is typed', async () => {
        passkey.mockReturnValue(new Promise(() => {}))
        vi.mocked(signInAction).mockResolvedValue(
          FormResponse.success({ email: 'lucia@uco.es' }),
        )
        render(<SignIn />)

        send('lucia@uco.es')

        await screen.findByRole('heading', { name: 'Verifica tu correo' })
      })
    })

    it('leaves the field as it was where the browser cannot offer them', async () => {
      render(<SignIn />)

      await screen.findByRole('button', { name: 'Entrar con llave de acceso' })
      expect(passkey).not.toHaveBeenCalled()
      expect(input().getAttribute('autocomplete')).toBeNull()
    })

    it('is not offered where the browser has no passkeys', () => {
      vi.unstubAllGlobals()
      render(<SignIn />)

      expect(button()).toBeNull()
      expect(input()).toBeTruthy()
    })
  })
})
