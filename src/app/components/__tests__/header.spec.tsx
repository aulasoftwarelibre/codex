import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeProvider } from 'next-themes'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { Header } from '@/app/components/header'
import { Notices } from '@/components/ui/notices'
import type { UserResponse } from '@/core/user/dto/responses/user.response'

const navigation = vi.hoisted(() => ({
  pathname: '/books',
  push: vi.fn(),
  query: '',
  replace: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  usePathname: () => navigation.pathname,
  useRouter: () => ({ push: navigation.push, replace: navigation.replace }),
  useSearchParams: () => new URLSearchParams(navigation.query),
}))
const signOut = vi.fn<() => Promise<void>>()

const system = { isDark: false }

beforeEach(() => {
  navigation.pathname = '/books'
  navigation.query = ''
  system.isDark = false
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (media) =>
      ({
        addEventListener: () => {},
        addListener: () => {},
        matches: media.includes('dark') && system.isDark,
        media,
        removeEventListener: () => {},
        removeListener: () => {},
      }) as unknown as MediaQueryList,
  )
})

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

const person = (...roles: string[]): UserResponse => ({
  email: 'marta@example.org',
  id: 'marta',
  image: '',
  name: 'Marta Cabello',
  roles: ['ROLE_USER', ...roles],
})

const page = (user?: UserResponse, loans = 0) => (
  <ThemeProvider attribute="class" defaultTheme="system">
    <Notices />
    <Header loans={loans} signOut={signOut} user={user} />
  </ThemeProvider>
)

async function openMenu(user: UserResponse, loans = 0) {
  render(page(user, loans))
  await userEvent.click(screen.getByRole('button', { name: 'Menú de usuario' }))
  return screen.getByRole('menu', { name: 'Menú de usuario' })
}

const items = (menu: HTMLElement) =>
  [...menu.querySelectorAll('[role^="menuitem"]')].map(
    (item) => item.textContent,
  )

const isDark = () => document.documentElement.classList.contains('dark')

describe('Header', () => {
  it('offers visitors to sign in, and nothing that needs an account', () => {
    render(page())

    expect(
      screen.getByRole('link', { name: 'Iniciar sesión' }).getAttribute('href'),
    ).toBe('/signin')
    expect(screen.queryByRole('button', { name: 'Menú de usuario' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Escanear un libro' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Gestión' })).toBeNull()
  })

  it('takes users to scan', () => {
    render(page(person()))

    expect(
      screen
        .getByRole('link', { name: 'Escanear un libro' })
        .getAttribute('href'),
    ).toBe('/scan')
  })

  it.each([
    ['/books', 'Catálogo'],
    ['/books/1/reviews', 'Catálogo'],
    ['/search', 'Catálogo'],
    ['/admin/users', 'Gestión'],
    ['/books/new', 'Gestión'],
    ['/books/1/edit', 'Gestión'],
  ])('marks the section of %s', (pathname, section) => {
    navigation.pathname = pathname
    render(page(person('ROLE_ADMIN')))

    const marked = within(screen.getByRole('navigation', { name: 'Principal' }))
      .getAllByRole('link')
      .filter((link) => link.hasAttribute('aria-current'))

    expect(marked.map((link) => link.textContent)).toEqual([section])
  })

  it('marks no section outside them', () => {
    navigation.pathname = '/scan'
    render(page(person('ROLE_ADMIN')))

    const sections = within(
      screen.getByRole('navigation', { name: 'Principal' }),
    ).getAllByRole('link')

    expect(sections).toHaveLength(2)
    expect(sections.some((link) => link.hasAttribute('aria-current'))).toBe(
      false,
    )
  })
})

describe('User menu', () => {
  const own = ['Mi perfil', 'Mis préstamos', 'Escanear']
  const end = ['Tema oscuro', 'Acerca de', 'Cerrar sesión']

  it('shows a user who is not a member their own pages', async () => {
    const menu = await openMenu(person())

    expect(items(menu)).toEqual([...own, ...end])
    expect(screen.getByText('marta@example.org')).toBeTruthy()
    expect(screen.queryByText('Socio')).toBeNull()
  })

  it('tells members that they are', async () => {
    const menu = await openMenu(person('ROLE_MEMBER'))

    expect(items(menu)).toEqual([...own, ...end])
    expect(screen.getByText('Socio')).toBeTruthy()
    expect(screen.queryByText('Administrador')).toBeNull()
  })

  it('adds management for admins', async () => {
    const menu = await openMenu(person('ROLE_MEMBER', 'ROLE_ADMIN'))

    expect(items(menu)).toEqual([
      ...own,
      'Libros',
      'Usuarios',
      'Préstamos',
      ...end,
    ])
    expect(screen.getByRole('group', { name: 'Administración' })).toBeTruthy()
    expect(screen.getByText('Socio')).toBeTruthy()
    expect(screen.getByText('Administrador')).toBeTruthy()
  })

  it('leads "Mis préstamos" to the loans of the profile', async () => {
    await openMenu(person())

    expect(
      screen
        .getByRole('menuitem', { name: 'Mis préstamos' })
        .getAttribute('href'),
    ).toBe('/settings/profile#mis-prestamos')
  })

  it('shows how many books they have on loan', async () => {
    const menu = await openMenu(person('ROLE_MEMBER'), 2)

    expect(items(menu)).toContain('Mis préstamos 2')
  })

  it('shows no number without books on loan', async () => {
    const menu = await openMenu(person('ROLE_MEMBER'), 0)

    expect(items(menu)).toContain('Mis préstamos')
  })

  it('shows the email once for someone without a name', async () => {
    await openMenu({ ...person(), name: '' })

    expect(screen.getAllByText('marta@example.org')).toHaveLength(1)
  })

  it('shows the credits in «Acerca de»', async () => {
    await openMenu(person())

    await userEvent.click(screen.getByRole('menuitem', { name: 'Acerca de' }))
    const dialog = screen.getByRole('dialog', { name: 'Acerca de Codex' })

    expect(
      within(dialog).getByRole('link', { name: 'Aula de Software Libre' }),
    ).toBeTruthy()
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Cerrar' }),
    )
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('signs out in one step', async () => {
    signOut.mockReturnValue(new Promise(() => {}))
    await openMenu(person())

    await userEvent.click(
      screen.getByRole('menuitem', { name: 'Cerrar sesión' }),
    )

    expect(signOut).toHaveBeenCalledOnce()
  })

  it('says so when it cannot sign out', async () => {
    // It only comes back when it fails: otherwise it leaves the page
    signOut.mockResolvedValue(undefined)
    await openMenu(person())

    await userEvent.click(
      screen.getByRole('menuitem', { name: 'Cerrar sesión' }),
    )

    await waitFor(() =>
      expect(
        screen.getByText('No se ha podido cerrar la sesión.'),
      ).toBeTruthy(),
    )
  })
})

describe('Signing out', () => {
  it('forgets the person on the device, except the theme and the camera', async () => {
    signOut.mockReturnValue(new Promise(() => {}))
    localStorage.setItem('theme', 'dark')
    localStorage.setItem('codex-camera', '{"deviceId":"back"}')
    localStorage.setItem('draft-review', 'Un libro estupendo')
    sessionStorage.setItem('last-search', 'tolkien')
    await openMenu(person())

    await userEvent.click(
      screen.getByRole('menuitem', { name: 'Cerrar sesión' }),
    )

    expect(Object.keys(localStorage).sort()).toEqual(['codex-camera', 'theme'])
    expect(sessionStorage.length).toBe(0)
  })
})

describe('Installing the app', () => {
  const IPHONE =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15'

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'standalone')
  })

  it('is offered when the browser allows it, and asks the browser', async () => {
    const prompt = vi.fn().mockResolvedValue(undefined)
    const offer = Object.assign(
      new Event('beforeinstallprompt', { cancelable: true }),
      {
        prompt,
        userChoice: Promise.resolve({ outcome: 'accepted' }),
      },
    )
    act(() => {
      window.dispatchEvent(offer)
    })
    expect(offer.defaultPrevented).toBe(true)
    await openMenu(person())

    await userEvent.click(
      screen.getByRole('menuitem', { name: 'Instalar la app' }),
    )

    expect(prompt).toHaveBeenCalledOnce()
  })

  it('explains the steps on an iPhone', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE)
    await openMenu(person())

    await userEvent.click(
      screen.getByRole('menuitem', { name: 'Instalar la app' }),
    )

    const dialog = await screen.findByRole('dialog', {
      name: 'Instalar la app',
    })
    expect(dialog.textContent).toContain('Compartir')
    expect(dialog.textContent).toContain('Añadir a pantalla de inicio')
  })

  it('is not offered inside the installed app', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE)
    Object.defineProperty(navigator, 'standalone', {
      configurable: true,
      value: true,
    })

    const menu = await openMenu(person())

    expect(items(menu)).not.toContain('Instalar la app')
  })

  it('is not offered where the browser cannot install it', async () => {
    const menu = await openMenu(person())

    expect(items(menu)).not.toContain('Instalar la app')
  })
})

describe('Theme', () => {
  it.each([true, false])('follows the system (dark: %s)', async (dark) => {
    system.isDark = dark
    await openMenu(person())

    const option = screen.getByRole('menuitemcheckbox', { name: 'Tema oscuro' })
    expect(option.getAttribute('aria-checked')).toBe(String(dark))
    expect(localStorage.getItem('theme')).toBeNull()
  })

  it('changes from the menu and is remembered', async () => {
    await openMenu(person())

    await userEvent.click(
      screen.getByRole('menuitemcheckbox', { name: 'Tema oscuro' }),
    )

    expect(isDark()).toBe(true)
    expect(localStorage.getItem('theme')).toBe('dark')
  })

  it('changes from the header for visitors', async () => {
    system.isDark = true
    render(page())
    const toggle = screen.getByRole('button', {
      name: 'Cambiar entre tema claro y oscuro',
    })

    await userEvent.click(toggle)
    expect(isDark()).toBe(false)

    await userEvent.click(toggle)
    expect(isDark()).toBe(true)
  })
})

describe('Search box', () => {
  const box = () =>
    screen.getByRole<HTMLInputElement>('searchbox', {
      name: 'Buscar en el catálogo',
    })

  it('leads to the results for what was typed', async () => {
    render(page())

    await userEvent.type(box(), ' c & perl {Enter}')

    expect(navigation.push).toHaveBeenCalledWith('/books?query=c+%26+perl')
  })

  it('leads to the catalog when it is empty', async () => {
    render(page())

    await userEvent.type(box(), '{Enter}')

    expect(navigation.push).toHaveBeenCalledWith('/books')
  })

  it('keeps the filters of the catalog and starts again from the first books', async () => {
    navigation.query = 'state=lent&sort=score&shown=24'
    render(page())

    await userEvent.type(box(), 'perl{Enter}')

    expect(navigation.push).toHaveBeenCalledWith(
      '/books?state=lent&sort=score&query=perl',
    )
  })

  it('filters the catalog while typing', async () => {
    navigation.query = 'state=free'
    render(page())

    await userEvent.type(box(), 'perl')

    await waitFor(() =>
      expect(navigation.replace).toHaveBeenLastCalledWith(
        '/books?state=free&query=perl',
        { scroll: false },
      ),
    )
    expect(navigation.push).not.toHaveBeenCalled()
  })

  it('waits for Enter outside the catalog', async () => {
    navigation.pathname = '/settings/profile'
    render(page())

    await userEvent.type(box(), 'perl')
    await new Promise((resolve) => setTimeout(resolve, 500))

    expect(navigation.replace).not.toHaveBeenCalled()
    expect(navigation.push).not.toHaveBeenCalled()
  })

  it('keeps what is being typed when the address catches up', async () => {
    const { rerender } = render(page())

    await userEvent.type(box(), 'perl ')
    navigation.query = 'query=perl'
    rerender(page())

    expect(box().value).toBe('perl ')
  })

  it('shows the search of the page, also when it changes', () => {
    navigation.query = 'query=perl'
    const { rerender } = render(page())
    expect(box().value).toBe('perl')

    navigation.query = 'query=rust'
    rerender(page())

    expect(box().value).toBe('rust')
  })

  it.each(['ctrlKey', 'metaKey'])('is focused with K and %s', (modifier) => {
    render(page())

    let isHandledByBrowser = true
    act(() => {
      isHandledByBrowser = fireEvent.keyDown(document.body, {
        key: 'k',
        [modifier]: true,
      })
    })

    expect(document.activeElement).toBe(box())
    expect(isHandledByBrowser).toBe(false)
  })

  it('is not focused with K alone', () => {
    render(page())

    fireEvent.keyDown(document.body, { key: 'k' })

    expect(document.activeElement).not.toBe(box())
  })
})
