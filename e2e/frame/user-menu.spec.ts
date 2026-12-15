import type { Page } from '@playwright/test'

import { ADMIN_AUTH_FILE, USER_AUTH_FILE } from '../tests/constants'
import { expect, test } from '../tests/fixtures'
import { setRoles } from '../tests/helpers/roles'
import { LoginPage } from '../tests/pages/login.page'

const OWN = ['Mi perfil', 'Mis préstamos', 'Escanear']
const MANAGEMENT = ['Libros', 'Usuarios', 'Préstamos']
const END = ['Tema oscuro', 'Acerca de', 'Cerrar sesión']

async function openMenu(page: Page) {
  await page.getByRole('button', { name: 'Menú de usuario' }).click()
  const menu = page.getByRole('menu', { name: 'Menú de usuario' })
  await expect(menu).toBeVisible()

  return menu
}

const header = (page: Page) => page.getByRole('banner')

test.describe('User menu', () => {
  test.describe('as a visitor', () => {
    test.use({ storageState: { cookies: [], origins: [] } })

    test('the header offers to sign in instead', async ({ page }) => {
      await page.goto('/')

      await expect(
        page.getByRole('button', { name: 'Menú de usuario' }),
      ).toHaveCount(0)
      await header(page).getByRole('link', { name: 'Iniciar sesión' }).click()

      await expect(page).toHaveURL('/signin')
    })

    test('"Cerrar sesión" signs out in one step', async ({ page }) => {
      const loginPage = new LoginPage(page)
      await loginPage.goto()
      const signedIn = await loginPage.login(`signout${Date.now()}@uco.es`)

      const menu = await openMenu(signedIn)
      await menu.getByRole('menuitem', { name: 'Cerrar sesión' }).click()

      await expect(
        header(signedIn).getByRole('link', { name: 'Iniciar sesión' }),
      ).toBeVisible()
      await signedIn.goto('/settings/profile')
      await expect(signedIn).toHaveURL('/signin')
    })
  })

  test.describe('as a signed-in user', () => {
    test.use({ storageState: USER_AUTH_FILE })

    test.afterEach(() =>
      setRoles('noreply@uco.es', ['ROLE_USER', 'ROLE_MEMBER']),
    )

    for (const { label, roles } of [
      { label: false, roles: ['ROLE_USER'] },
      { label: true, roles: ['ROLE_USER', 'ROLE_MEMBER'] },
    ]) {
      test(`has their own pages: ${roles.join(', ')}`, async ({ page }) => {
        await setRoles('noreply@uco.es', roles)
        await page.goto('/')

        const menu = await openMenu(page)

        await expect(menu.locator('[role^=menuitem]')).toHaveText([
          ...OWN,
          ...END,
        ])
        await expect(page.getByText('noreply@uco.es')).toBeVisible()
        await expect(page.getByText('Socio', { exact: true })).toHaveCount(
          label ? 1 : 0,
        )
      })
    }

    test('leads to the profile without loading the page again', async ({
      page,
    }) => {
      await page.goto('/')
      await page.evaluate(() => {
        document.body.dataset.loaded = 'once'
      })

      const menu = await openMenu(page)
      await menu.getByRole('menuitem', { name: 'Mi perfil' }).click()

      await expect(page).toHaveURL('/settings/profile')
      await expect(page.locator('body')).toHaveAttribute('data-loaded', 'once')
    })
  })

  test.describe('as an admin', () => {
    test.use({ storageState: ADMIN_AUTH_FILE })

    test('has management too', async ({ page }) => {
      await page.goto('/')

      const menu = await openMenu(page)

      await expect(menu.locator('[role^=menuitem]')).toHaveText([
        ...OWN,
        ...MANAGEMENT,
        ...END,
      ])
      await expect(
        page.getByText('Administrador', { exact: true }),
      ).toBeVisible()

      await menu.getByRole('menuitem', { name: 'Usuarios' }).click()
      await expect(page).toHaveURL('/admin/users')
      await expect(
        page
          .getByRole('navigation', { name: 'Principal' })
          .locator('[aria-current=page]'),
      ).toHaveText('Gestión')
    })
  })
})
