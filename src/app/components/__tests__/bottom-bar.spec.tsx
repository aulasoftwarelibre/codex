import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { BottomBar } from '@/app/components/bottom-bar'
import type { UserResponse } from '@/core/user/dto/responses/user.response'

const navigation = vi.hoisted(() => ({ pathname: '/books' }))

vi.mock('next/navigation', () => ({
  usePathname: () => navigation.pathname,
}))

afterEach(() => {
  cleanup()
  navigation.pathname = '/books'
})

const person = (...roles: string[]): UserResponse => ({
  email: 'marta@example.org',
  id: 'marta',
  image: '',
  name: 'Marta Cabello',
  roles: ['ROLE_USER', ...roles],
})

const labels = () =>
  screen.getAllByRole('link').map(({ textContent }) => textContent)

describe('BottomBar', () => {
  it('is not there for visitors', () => {
    const { container } = render(<BottomBar />)

    expect(container.textContent).toBe('')
    expect(screen.queryByRole('navigation')).toBeNull()
  })

  it.each([
    ['a user', person()],
    ['a member', person('ROLE_MEMBER')],
  ])('has the catalog and the loans for %s', (_, user) => {
    render(<BottomBar user={user} />)

    expect(labels()).toEqual(['Catálogo', 'Mis préstamos'])
  })

  it('has management too for admins', () => {
    render(<BottomBar user={person('ROLE_ADMIN')} />)

    expect(labels()).toEqual(['Catálogo', 'Mis préstamos', 'Gestión'])
  })

  it.each([
    ['/books/1/loans', 'Catálogo'],
    ['/settings/profile', 'Mis préstamos'],
    ['/admin/users', 'Gestión'],
  ])('marks the section of %s', (pathname, section) => {
    navigation.pathname = pathname
    render(<BottomBar user={person('ROLE_ADMIN')} />)

    expect(screen.getByRole('link', { current: 'page' }).textContent).toBe(
      section,
    )
  })
})
