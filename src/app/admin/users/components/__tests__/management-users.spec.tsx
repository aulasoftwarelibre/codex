import { act, cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { startTransition, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ManagementUsers } from '@/app/admin/users/components/management-users'
import {
  type ManagementUsersRequest,
  parseManagementUsersRequest,
} from '@/core/user/dto/requests/management-users.request'
import type {
  ManagementUserDetails,
  ManagementUsersResponse,
} from '@/core/user/dto/responses/management-users.response'

const mocks = vi.hoisted(() => ({
  deleteUser: vi.fn(),
  editUser: vi.fn(),
  enableUser: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
  registerUser: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }),
}))
vi.mock('@/core/user/infrastructure/actions/enable-user', () => ({
  enableUser: mocks.enableUser,
}))
vi.mock('@/core/user/infrastructure/actions/edit-user', () => ({
  editUser: mocks.editUser,
}))
vi.mock('@/core/user/infrastructure/actions/delete-user', () => ({
  deleteUser: mocks.deleteUser,
}))

vi.mock('@/core/user/infrastructure/actions/register-user', () => ({
  registerUser: mocks.registerUser,
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const data = (
  patch: Partial<ManagementUsersResponse> = {},
): ManagementUsersResponse => ({
  counts: { admins: 3, all: 86, members: 54, none: 31 },
  library: { admins: 3, members: 54, users: 86 },
  page: 1,
  total: 86,
  users: [
    {
      email: 'alvaro.pineda@example.org',
      id: 'alvaro',
      image: '',
      isAdmin: false,
      isMember: true,
      name: 'Álvaro Pineda',
      openLoans: 1,
      registeredAt: new Date('2025-09-12T10:00:00Z'),
    },
    {
      email: 'marta.cabello@example.org',
      id: 'marta',
      image: '',
      isAdmin: true,
      isMember: true,
      name: 'Marta Cabello',
      openLoans: 2,
      registeredAt: new Date('2023-09-01T10:00:00Z'),
    },
    {
      email: 'noelia.vargas@example.org',
      id: 'noelia',
      image: '',
      isAdmin: false,
      isMember: false,
      name: 'noelia.vargas@example.org',
      openLoans: 0,
      registeredAt: new Date('2026-12-09T10:00:00Z'),
    },
  ],
  ...patch,
})

const show = (
  response = data(),
  request: ManagementUsersRequest = parseManagementUsersRequest({}),
  editing?: ManagementUserDetails,
) =>
  render(
    <ManagementUsers data={response} editing={editing} request={request} />,
  )

const alvaro = (
  patch: Partial<ManagementUserDetails> = {},
): ManagementUserDetails => ({
  ...(data().users[0] as ManagementUserDetails),
  keepsAdminRole: false,
  ...patch,
})

const editing = (patch: Partial<ManagementUserDetails> = {}) =>
  show(data(), parseManagementUsersRequest({ edit: 'alvaro' }), alvaro(patch))

let refreshEditing: (user: ManagementUserDetails) => void = () => {}

function RefreshingPage() {
  const [user, setUser] = useState(alvaro())
  refreshEditing = setUser
  return (
    <ManagementUsers
      data={data()}
      editing={user}
      request={parseManagementUsersRequest({ edit: 'alvaro' })}
    />
  )
}

const panel = () => screen.getByRole('region', { name: 'Álvaro Pineda' })

const table = () => screen.getByRole('grid', { name: 'Usuarios' })

describe('ManagementUsers', () => {
  it('lists each user with roles, open loans and registration date', () => {
    show()

    const marta = within(table()).getByRole('row', { name: /Marta Cabello/ })
    expect(marta.textContent).toContain('marta.cabello@example.org')
    expect(marta.textContent).toContain('Socio')
    expect(marta.textContent).toContain('Administrador')
    expect(marta.textContent).toContain('2')
    expect(marta.textContent).toContain('1 sep 2023')
    const noelia = within(table()).getByRole('row', {
      name: /noelia\.vargas@example\.org/,
    })
    expect(noelia.textContent).toContain('Sin rol')
  })

  it('summarises everyone', () => {
    show()

    expect(
      screen.getByText('86 usuarios, 54 socios y 3 administradores'),
    ).toBeDefined()
  })

  it('shows how many users each filter leaves and puts the choice in the address', async () => {
    show()

    const roles = screen.getByRole('radiogroup', { name: 'Rol' })
    expect(
      within(roles).getByRole('radio', { name: /Sin rol/ }).textContent,
    ).toContain('31')
    await userEvent.click(within(roles).getByRole('radio', { name: /Socios/ }))

    expect(mocks.push).toHaveBeenCalledWith('/admin/users?role=members', {
      scroll: false,
    })
  })

  it('puts the search in the address and goes back to the first page', async () => {
    show(data(), parseManagementUsersRequest({ page: '2', role: 'admins' }))

    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Buscar usuarios' }),
      'alvaro{Enter}',
    )

    expect(mocks.push).toHaveBeenCalledWith(
      '/admin/users?query=alvaro&role=admins',
      { scroll: false },
    )
  })

  it('moves between pages through the address', async () => {
    show()

    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))

    expect(mocks.push).toHaveBeenCalledWith('/admin/users?page=2', {
      scroll: false,
    })
  })

  it('grants and withdraws membership from the list', async () => {
    show()

    await userEvent.click(
      within(table()).getByRole('switch', {
        name: 'Socio: noelia.vargas@example.org',
      }),
    )
    expect(mocks.enableUser).toHaveBeenCalledWith(
      'noelia.vargas@example.org',
      true,
    )

    await userEvent.click(
      within(table()).getByRole('switch', { name: 'Socio: Álvaro Pineda' }),
    )
    expect(mocks.enableUser).toHaveBeenCalledWith(
      'alvaro.pineda@example.org',
      false,
    )
    expect(mocks.refresh).toHaveBeenCalled()
  })

  it('says so when nothing matches', () => {
    show(
      data({
        counts: { admins: 0, all: 0, members: 0, none: 0 },
        total: 0,
        users: [],
      }),
      parseManagementUsersRequest({ query: 'zzz' }),
    )

    expect(screen.getByText('Ningún usuario coincide.')).toBeDefined()
  })

  describe('editing a user', () => {
    it('opens the panel through the address, keeping the list as it was', async () => {
      show(data(), parseManagementUsersRequest({ page: '2', role: 'members' }))

      await userEvent.click(
        within(table()).getByRole('button', { name: 'Editar Álvaro Pineda' }),
      )

      expect(mocks.push).toHaveBeenCalledWith(
        '/admin/users?role=members&page=2&edit=alvaro',
        { scroll: false },
      )
    })

    it('shows the details and roles of the user', () => {
      editing()

      expect(
        within(panel()).getByText('Alta el 12 de septiembre de 2025'),
      ).toBeDefined()
      expect(
        within(panel()).getByRole<HTMLInputElement>('textbox', {
          name: 'Nombre',
        }).value,
      ).toBe('Álvaro Pineda')
      expect(
        within(panel()).getByRole<HTMLInputElement>('textbox', {
          name: 'Correo',
        }).value,
      ).toBe('alvaro.pineda@example.org')
      expect(
        within(panel()).getByRole<HTMLInputElement>('switch', { name: 'Socio' })
          .checked,
      ).toBe(true)
      expect(
        within(panel()).getByRole<HTMLInputElement>('switch', {
          name: 'Administrador',
        }).checked,
      ).toBe(false)
    })

    it('follows a role changed from the list while open', () => {
      const request = parseManagementUsersRequest({ edit: 'alvaro' })
      const { rerender } = show(data(), request, alvaro())
      const withdrawn = data({
        users: data().users.map((user) =>
          user.id === 'alvaro' ? { ...user, isMember: false } : user,
        ),
      })

      rerender(
        <ManagementUsers
          data={withdrawn}
          editing={alvaro({ isMember: false })}
          request={request}
        />,
      )

      expect(
        within(panel()).getByRole<HTMLInputElement>('switch', { name: 'Socio' })
          .checked,
      ).toBe(false)
    })

    it('leaves the name empty for a user without one', () => {
      show(data(), parseManagementUsersRequest({ edit: 'noelia' }), {
        ...(data().users[2] as ManagementUserDetails),
        keepsAdminRole: false,
      })

      const form = screen.getByRole('form', { name: 'Editar usuario' })
      expect(
        within(form).getByRole<HTMLInputElement>('textbox', { name: 'Nombre' })
          .value,
      ).toBe('')
    })

    it('warns that the user has books on loan', () => {
      editing({ openLoans: 1 })

      expect(panel().textContent).toContain(
        'Tiene 1 préstamo abierto. Si deja de ser socio, sigue siendo el prestatario hasta que devuelva el libro.',
      )
    })

    it('does not warn when the user has no loans', () => {
      editing({ openLoans: 0 })

      expect(panel().textContent).not.toContain('préstamo abierto')
    })

    it('saves what was typed and closes the panel', async () => {
      mocks.editUser.mockResolvedValue({
        data: {},
        message: 'Usuario actualizado.',
        success: true,
      })
      editing()

      const name = within(panel()).getByRole('textbox', { name: 'Nombre' })
      await userEvent.clear(name)
      await userEvent.type(name, 'Álvaro P.')
      await userEvent.click(
        within(panel()).getByRole('switch', { name: 'Administrador' }),
      )
      await userEvent.click(
        within(panel()).getByRole('button', { name: 'Guardar' }),
      )

      const sent = mocks.editUser.mock.calls[0]?.[1] as FormData
      expect(sent.get('id')).toBe('alvaro')
      expect(sent.get('name')).toBe('Álvaro P.')
      expect(sent.get('email')).toBe('alvaro.pineda@example.org')
      expect(sent.has('isMember')).toBe(true)
      expect(sent.has('isAdmin')).toBe(true)
      await vi.waitFor(() =>
        expect(mocks.push).toHaveBeenCalledWith('/admin/users', {
          scroll: false,
        }),
      )
    })

    it('closes the panel after saving a role change', async () => {
      // The action's response carries the refreshed user, as updateTag does
      mocks.editUser.mockImplementation(async () => {
        startTransition(() => refreshEditing(alvaro({ isMember: false })))
        return { data: {}, message: 'Usuario actualizado.', success: true }
      })
      render(<RefreshingPage />)

      await userEvent.click(
        within(panel()).getByRole('switch', { name: 'Socio' }),
      )
      await userEvent.click(
        within(panel()).getByRole('button', { name: 'Guardar' }),
      )

      await vi.waitFor(() =>
        expect(mocks.push).toHaveBeenCalledWith('/admin/users', {
          scroll: false,
        }),
      )
    })

    it('shows a repeated email next to the field and keeps the panel open', async () => {
      mocks.editUser.mockResolvedValue({
        data: {},
        errors: [
          {
            code: 'custom',
            message: 'Ya hay otro usuario con este correo.',
            path: ['email'],
          },
        ],
        success: false,
      })
      editing()

      const email = within(panel()).getByRole('textbox', { name: 'Correo' })
      await userEvent.clear(email)
      await userEvent.type(email, 'taken@example.org')
      await userEvent.click(
        within(panel()).getByRole('button', { name: 'Guardar' }),
      )

      expect((await within(panel()).findByRole('alert')).textContent).toBe(
        'Ya hay otro usuario con este correo.',
      )
      expect(email).toHaveProperty('value', 'taken@example.org')
      expect(mocks.push).not.toHaveBeenCalled()
    })

    it('drops a failed save error once the list changes a role', async () => {
      mocks.editUser.mockResolvedValue({
        data: {},
        errors: [
          {
            code: 'custom',
            message: 'Ya hay otro usuario con este correo.',
            path: ['email'],
          },
        ],
        success: false,
      })
      render(<RefreshingPage />)

      const email = within(panel()).getByRole('textbox', { name: 'Correo' })
      await userEvent.clear(email)
      await userEvent.type(email, 'taken@example.org')
      await userEvent.click(
        within(panel()).getByRole('button', { name: 'Guardar' }),
      )
      await within(panel()).findByRole('alert')

      act(() => refreshEditing(alvaro({ isMember: false })))

      expect(
        within(panel()).getByRole<HTMLInputElement>('textbox', {
          name: 'Correo',
        }).value,
      ).toBe('alvaro.pineda@example.org')
      expect(within(panel()).queryByRole('alert')).toBeNull()

      act(() => refreshEditing(alvaro({ isMember: true })))

      expect(within(panel()).queryByRole('alert')).toBeNull()
    })

    it('explains why an address in ADMIN_EMAILS keeps the admin role', () => {
      editing({ isAdmin: true, keepsAdminRole: true })

      const admin = within(panel()).getByRole<HTMLInputElement>('switch', {
        name: 'Administrador',
      })
      expect(admin.disabled).toBe(true)
      expect(panel().textContent).toContain(
        'Su correo está en ADMIN_EMAILS: recupera el rol cada vez que inicia sesión.',
      )
    })

    it('closes without saving', async () => {
      show(
        data(),
        parseManagementUsersRequest({ edit: 'alvaro', role: 'members' }),
        alvaro(),
      )

      await userEvent.click(
        within(panel()).getByRole('button', { name: 'Cancelar' }),
      )

      expect(mocks.editUser).not.toHaveBeenCalled()
      expect(mocks.push).toHaveBeenCalledWith('/admin/users?role=members', {
        scroll: false,
      })
    })
  })

  describe('registering a user', () => {
    const adding = (query = {}) =>
      show(data(), parseManagementUsersRequest({ edit: 'new', ...query }))

    const form = () => screen.getByRole('form', { name: 'Añadir usuario' })

    it('opens an empty panel through the address, keeping the list as it was', () => {
      show(data(), parseManagementUsersRequest({ role: 'members' }))

      expect(
        screen
          .getByRole('link', { name: 'Añadir usuario' })
          .getAttribute('href'),
      ).toBe('/admin/users?role=members&edit=new')
    })

    it('shows empty fields and both roles off', () => {
      adding()

      expect(
        within(form()).getByRole<HTMLInputElement>('textbox', {
          name: 'Nombre',
        }).value,
      ).toBe('')
      expect(
        within(form()).getByRole<HTMLInputElement>('textbox', {
          name: 'Correo',
        }).value,
      ).toBe('')
      expect(
        within(form()).getByRole<HTMLInputElement>('switch', { name: 'Socio' })
          .checked,
      ).toBe(false)
      expect(
        within(form()).queryByRole('button', { name: 'Eliminar' }),
      ).toBeNull()
    })

    it('registers what was typed and closes the panel', async () => {
      mocks.registerUser.mockResolvedValue({
        data: {},
        message: 'Usuario registrado.',
        success: true,
      })
      adding()

      await userEvent.type(
        within(form()).getByRole('textbox', { name: 'Nombre' }),
        'Ana López',
      )
      await userEvent.type(
        within(form()).getByRole('textbox', { name: 'Correo' }),
        'ana@example.org',
      )
      await userEvent.click(
        within(form()).getByRole('switch', { name: 'Socio' }),
      )
      await userEvent.click(
        within(form()).getByRole('button', { name: 'Guardar' }),
      )

      await vi.waitFor(() => expect(mocks.registerUser).toHaveBeenCalled())
      const sent = mocks.registerUser.mock.calls[0]?.[1] as FormData
      expect(sent.get('name')).toBe('Ana López')
      expect(sent.get('email')).toBe('ana@example.org')
      expect(sent.has('isMember')).toBe(true)
      expect(sent.has('isAdmin')).toBe(false)
      await vi.waitFor(() =>
        expect(mocks.push).toHaveBeenCalledWith('/admin/users', {
          scroll: false,
        }),
      )
    })

    it('shows a repeated email next to the field and keeps the panel open', async () => {
      mocks.registerUser.mockResolvedValue({
        data: {},
        errors: [
          {
            code: 'custom',
            message: 'Ya hay otro usuario con este correo.',
            path: ['email'],
          },
        ],
        success: false,
      })
      adding()

      await userEvent.type(
        within(form()).getByRole('textbox', { name: 'Correo' }),
        'taken@example.org',
      )
      await userEvent.click(
        within(form()).getByRole('button', { name: 'Guardar' }),
      )

      expect((await within(form()).findByRole('alert')).textContent).toBe(
        'Ya hay otro usuario con este correo.',
      )
      expect(mocks.push).not.toHaveBeenCalled()
    })

    it('closes without registering', async () => {
      adding()

      await userEvent.click(
        within(form()).getByRole('button', { name: 'Cancelar' }),
      )

      expect(mocks.registerUser).not.toHaveBeenCalled()
      expect(mocks.push).toHaveBeenCalledWith('/admin/users', {
        scroll: false,
      })
    })
  })

  describe('deleting a user', () => {
    const dialog = () =>
      screen.getByRole('alertdialog', { name: '¿Eliminar a Álvaro Pineda?' })
    const confirm = () =>
      within(dialog()).getByRole<HTMLButtonElement>('button', {
        name: 'Eliminar usuario',
      })

    const openDialog = async (patch: Partial<ManagementUserDetails> = {}) => {
      editing({ openLoans: 0, ...patch })
      await userEvent.click(
        within(panel()).getByRole('button', { name: 'Eliminar' }),
      )
    }

    it('asks for their email before deleting', async () => {
      await openDialog()

      expect(dialog().textContent).toContain(
        'Se borra su cuenta y no podrá iniciar sesión. Sus reseñas se eliminan y su histórico de préstamos se conserva sin nombre.',
      )
      expect(confirm().disabled).toBe(true)
      const email = within(dialog()).getByRole('textbox', {
        name: 'Escribe su correo para confirmar',
      })
      expect(email).toHaveProperty('placeholder', 'alvaro.pineda@example.org')

      await userEvent.type(email, 'alvaro.pineda@example.com')
      expect(confirm().disabled).toBe(true)
    })

    it('deletes them once the email is typed, and closes the panel', async () => {
      mocks.deleteUser.mockResolvedValue({
        data: {},
        message: 'Usuario eliminado.',
        success: true,
      })
      await openDialog()

      await userEvent.type(
        within(dialog()).getByRole('textbox', {
          name: 'Escribe su correo para confirmar',
        }),
        'Alvaro.Pineda@example.org',
      )
      await userEvent.click(confirm())

      const sent = mocks.deleteUser.mock.calls[0]?.[1] as FormData
      expect(sent.get('id')).toBe('alvaro')
      expect(sent.get('email')).toBe('Alvaro.Pineda@example.org')
      expect(mocks.editUser).not.toHaveBeenCalled()
      await vi.waitFor(() =>
        expect(mocks.push).toHaveBeenCalledWith('/admin/users', {
          scroll: false,
        }),
      )
    })

    it('says why a user with open loans cannot be deleted', async () => {
      await openDialog({ openLoans: 2 })

      expect(dialog().textContent).toContain(
        'Tiene 2 préstamos abiertos. Para eliminarlo, antes hay que registrar su devolución.',
      )
      expect(
        within(dialog()).queryByRole('textbox', {
          name: 'Escribe su correo para confirmar',
        }),
      ).toBeNull()
      expect(confirm().disabled).toBe(true)
    })

    it('shows why the server refused and stays open', async () => {
      mocks.deleteUser.mockResolvedValue({
        data: {},
        errors: [
          {
            code: 'custom',
            message: 'Codex necesita al menos un administrador.',
            path: ['id'],
          },
        ],
        success: false,
      })
      await openDialog({ isAdmin: true })

      await userEvent.type(
        within(dialog()).getByRole('textbox', {
          name: 'Escribe su correo para confirmar',
        }),
        'alvaro.pineda@example.org',
      )
      await userEvent.click(confirm())

      expect(
        await within(dialog()).findByText(
          'Codex necesita al menos un administrador.',
        ),
      ).toBeTruthy()
      expect(mocks.push).not.toHaveBeenCalled()
    })

    it('closes without deleting', async () => {
      await openDialog()

      await userEvent.click(
        within(dialog()).getByRole('button', { name: 'Cancelar' }),
      )

      expect(screen.queryByRole('alertdialog')).toBeNull()
      expect(mocks.deleteUser).not.toHaveBeenCalled()
      expect(panel()).toBeTruthy()
    })
  })
})
