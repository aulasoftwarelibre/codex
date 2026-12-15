import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ManagementUsers } from '@/app/admin/users/components/management-users'
import {
  type ManagementUsersRequest,
  parseManagementUsersRequest,
} from '@/core/user/dto/requests/management-users.request'
import type { ManagementUsersResponse } from '@/core/user/dto/responses/management-users.response'

const mocks = vi.hoisted(() => ({
  enableUser: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }),
}))
vi.mock('@/core/user/infrastructure/actions/enable-user', () => ({
  enableUser: mocks.enableUser,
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
) => render(<ManagementUsers data={response} request={request} />)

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
})
