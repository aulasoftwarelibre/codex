import type { Page } from '@playwright/test'

import { USER_AUTH_FILE } from '../tests/constants'
import { expect, test } from '../tests/fixtures'

test.use({ storageState: USER_AUTH_FILE })

const footer = (page: Page) => page.getByRole('contentinfo')

test.describe('Footer', () => {
  test('shows the credits outside phones', async ({ page }) => {
    await page.goto('/')

    await expect(
      footer(page).getByRole('link', { name: 'Aula de Software Libre' }),
    ).toBeVisible()
  })

  test.describe('on a phone', () => {
    test.use({ viewport: { height: 844, width: 390 } })

    test('leaves the credits to «Acerca de» in the user menu', async ({
      page,
    }) => {
      await page.goto('/')
      await expect(footer(page)).toBeHidden()

      await page.getByRole('button', { name: 'Menú de usuario' }).click()
      await page.getByRole('menuitem', { name: 'Acerca de' }).click()
      const dialog = page.getByRole('dialog', { name: 'Acerca de Codex' })

      await expect(
        dialog.getByRole('link', { name: 'Aula de Software Libre' }),
      ).toBeVisible()
      await dialog.getByRole('button', { name: 'Cerrar' }).click()
      await expect(dialog).toBeHidden()
    })

    test.describe('as a visitor', () => {
      test.use({ storageState: { cookies: [], origins: [] } })

      test('shows the credits, as there is no bottom bar', async ({ page }) => {
        await page.goto('/')

        await expect(
          footer(page).getByRole('link', { name: 'Aula de Software Libre' }),
        ).toBeVisible()
      })
    })
  })
})
