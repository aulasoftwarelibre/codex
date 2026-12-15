import type { Page } from '@playwright/test'

import { USER_AUTH_FILE } from '../tests/constants'
import { expect, test } from '../tests/fixtures'

test.use({ storageState: USER_AUTH_FILE })

const footer = (page: Page) => page.getByRole('contentinfo')
const credits = (page: Page) =>
  footer(page).getByRole('link', { name: 'Aula de Software Libre' })
const about = (page: Page) =>
  footer(page).getByRole('button', { name: 'Acerca de' })

test.describe('Footer', () => {
  test('shows the credits outside phones', async ({ page }) => {
    await page.goto('/')

    await expect(credits(page)).toBeVisible()
    await expect(about(page)).toBeHidden()
  })

  test.describe('on a phone', () => {
    test.use({ viewport: { height: 844, width: 390 } })

    test('keeps the credits in «Acerca de»', async ({ page }) => {
      await page.goto('/')
      await expect(credits(page)).toBeHidden()

      await about(page).click()
      const dialog = page.getByRole('dialog', { name: 'Acerca de Codex' })

      await expect(
        dialog.getByRole('link', { name: 'Aula de Software Libre' }),
      ).toBeVisible()
      await dialog.getByRole('button', { name: 'Cerrar' }).click()
      await expect(dialog).toBeHidden()
    })
  })
})
