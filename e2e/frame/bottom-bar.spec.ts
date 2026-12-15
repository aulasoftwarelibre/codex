import type { Page } from '@playwright/test'

import { ADMIN_AUTH_FILE, USER_AUTH_FILE } from '../tests/constants'
import { expect, test } from '../tests/fixtures'
import { setRoles } from '../tests/helpers/roles'

test.use({ viewport: { height: 844, width: 390 } })

const bar = (page: Page) => page.getByRole('navigation', { name: 'Navegación' })

test.describe('Bottom bar', () => {
  test.describe('as a visitor', () => {
    test.use({ storageState: { cookies: [], origins: [] } })

    test('is not there', async ({ page }) => {
      await page.goto('/')

      await expect(
        page.getByRole('searchbox', { name: 'Buscar en el catálogo' }),
      ).toBeVisible()
      await expect(bar(page)).toHaveCount(0)
    })
  })

  test.describe('as a signed-in user', () => {
    test.use({ storageState: USER_AUTH_FILE })

    test.afterEach(() =>
      setRoles('noreply@uco.es', ['ROLE_USER', 'ROLE_MEMBER']),
    )

    for (const roles of [['ROLE_USER'], ['ROLE_USER', 'ROLE_MEMBER']]) {
      test(`leads to the catalog and the loans: ${roles.join(', ')}`, async ({
        page,
      }) => {
        await setRoles('noreply@uco.es', roles)
        await page.goto('/')
        const current = bar(page).locator('[aria-current=page]')

        // Chrome rounds a sticky offset to whole pixels: a fraction may stay out
        await expect(bar(page)).toBeInViewport({ ratio: 0.99 })
        await expect(bar(page).getByRole('link')).toHaveText([
          'Catálogo',
          'Mis préstamos',
        ])
        await expect(current).toHaveText('Catálogo')

        await bar(page).getByRole('link', { name: 'Mis préstamos' }).click()

        await expect(page).toHaveURL('/settings/profile#mis-prestamos')
        await expect(current).toHaveText('Mis préstamos')
      })
    }

    test('is only on phones', async ({ page }) => {
      await page.goto('/')
      await expect(bar(page)).toBeVisible()

      await page.setViewportSize({ height: 1112, width: 834 })

      await expect(bar(page)).toBeHidden()
      await expect(
        page.getByRole('navigation', { name: 'Principal' }),
      ).toBeVisible()
    })
  })

  test.describe('as an admin', () => {
    test.use({ storageState: ADMIN_AUTH_FILE })

    test('leads to management too', async ({ page }) => {
      await page.goto('/')

      await expect(bar(page).getByRole('link')).toHaveText([
        'Catálogo',
        'Mis préstamos',
        'Gestión',
      ])
      await bar(page).getByRole('link', { name: 'Gestión' }).click()

      await expect(page).toHaveURL('/admin/books')
    })
  })
})
