import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeProvider } from 'next-themes'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ProfileForm } from '@/app/settings/components/profile-form'
import { FormResponse } from '@/lib/zod/form-response'

vi.mock('server-only', () => ({}))
const updateSetting = vi.hoisted(() => vi.fn())
vi.mock('@/core/user/infrastructure/actions/update-setting', () => ({
  updateSetting,
}))
vi.mock('@/components/ui/notices', () => ({
  notifyError: vi.fn(),
  notifySuccess: vi.fn(),
}))

const user = {
  email: 'jane@example.org',
  id: '1',
  image: '',
  name: 'Jane Doe',
  roles: ['ROLE_USER', 'ROLE_MEMBER'],
}
const signOut = vi.fn<() => Promise<void>>()
const deleteAccount = vi.fn()

beforeEach(() => {
  localStorage.clear()
  document.documentElement.className = ''
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (media) =>
      ({
        addEventListener: () => {},
        addListener: () => {},
        matches: false,
        media,
        removeEventListener: () => {},
        removeListener: () => {},
      }) as unknown as MediaQueryList,
  )
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

function show(openLoans = 0) {
  render(
    <ThemeProvider attribute="class" defaultTheme="system">
      <ProfileForm
        deleteAccount={deleteAccount}
        openLoans={openLoans}
        signOut={signOut}
        user={user}
      />
    </ThemeProvider>,
  )
}

describe('ProfileForm', () => {
  it('shows the email, which cannot be changed, and the roles', () => {
    show()

    expect(
      screen.getByRole('textbox', { name: 'Dirección de correo electrónico' }),
    ).toHaveProperty('readOnly', true)
    expect(screen.getByText('Socio')).toBeTruthy()
  })

  it('saves the new name', async () => {
    updateSetting.mockResolvedValue(FormResponse.success({}, 'Perfil'))
    show()

    const input = screen.getByRole('textbox', { name: 'Nombre visible' })
    await userEvent.clear(input)
    await userEvent.type(input, 'John Doe')
    await userEvent.click(
      screen.getByRole('button', { name: 'Guardar cambios' }),
    )

    await waitFor(() => expect(updateSetting).toHaveBeenCalled())
    const sent = updateSetting.mock.lastCall?.[1] as FormData
    expect(sent.get('value')).toBe('John Doe')
  })

  it('shows the error next to the name and keeps what was typed', async () => {
    updateSetting.mockResolvedValue(
      FormResponse.custom(['value'], 'Demasiado corto', {
        field: 'name',
        value: 'x',
      }),
    )
    show()

    const input = screen.getByRole('textbox', { name: 'Nombre visible' })
    await userEvent.clear(input)
    await userEvent.type(input, 'x')
    await userEvent.click(
      screen.getByRole('button', { name: 'Guardar cambios' }),
    )

    expect(await screen.findByText('Demasiado corto')).toBeTruthy()
    expect(input).toHaveProperty('value', 'x')
  })

  it('applies the chosen theme at once and remembers it', async () => {
    show()

    await userEvent.click(screen.getByRole('radio', { name: 'Oscuro' }))

    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(localStorage.getItem('theme')).toBe('dark')
    expect(updateSetting).not.toHaveBeenCalled()
  })

  it('signs out', async () => {
    signOut.mockImplementation(() => new Promise(() => {}))
    show()

    await userEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

    expect(signOut).toHaveBeenCalled()
  })

  describe('deleting the account', () => {
    it('explains that the books must be returned first, and cannot confirm', async () => {
      show(2)

      expect(
        screen.getByText(
          'Para eliminar tu cuenta tienes que haber devuelto todos tus libros.',
        ),
      ).toBeTruthy()
      await userEvent.click(
        screen.getByRole('button', { name: 'Eliminar mi cuenta' }),
      )

      expect(
        await screen.findByText(/Tienes 2 préstamos abiertos/),
      ).toBeTruthy()
      expect(
        screen
          .getByRole('button', { name: 'Eliminar cuenta' })
          .hasAttribute('disabled'),
      ).toBe(true)
      expect(deleteAccount).not.toHaveBeenCalled()
    })

    it('asks for the email, deletes, and signs out', async () => {
      deleteAccount.mockResolvedValue(
        FormResponse.success({ email: '', id: '1' }, 'Cuenta eliminada.'),
      )
      signOut.mockImplementation(() => new Promise(() => {}))
      show()

      await userEvent.click(
        screen.getByRole('button', { name: 'Eliminar mi cuenta' }),
      )
      const confirm = await screen.findByRole('button', {
        name: 'Eliminar cuenta',
      })
      expect(confirm.hasAttribute('disabled')).toBe(true)
      await userEvent.type(
        screen.getByRole('textbox', {
          name: 'Escribe tu correo para confirmar',
        }),
        'jane@example.org',
      )
      await userEvent.click(confirm)

      await waitFor(() => expect(deleteAccount).toHaveBeenCalled())
      const sent = deleteAccount.mock.lastCall?.[1] as FormData
      expect(sent.get('email')).toBe('jane@example.org')
      await waitFor(() => expect(signOut).toHaveBeenCalled())
    })

    it('shows why the server refuses, and stays signed in', async () => {
      deleteAccount.mockResolvedValue(
        FormResponse.custom(
          ['id'],
          'Codex necesita al menos un administrador.',
          { email: '', id: '1' },
        ),
      )
      show()

      await userEvent.click(
        screen.getByRole('button', { name: 'Eliminar mi cuenta' }),
      )
      await userEvent.type(
        await screen.findByRole('textbox', {
          name: 'Escribe tu correo para confirmar',
        }),
        'jane@example.org',
      )
      await userEvent.click(
        screen.getByRole('button', { name: 'Eliminar cuenta' }),
      )

      expect(
        await screen.findByText('Codex necesita al menos un administrador.'),
      ).toBeTruthy()
      expect(signOut).not.toHaveBeenCalled()
    })
  })
})
