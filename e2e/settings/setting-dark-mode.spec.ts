import { expect, test } from '@playwright/test'

import { USER_AUTH_FILE } from '../tests/constants'

const TOGGLE = 'Cambiar entre tema claro y oscuro'

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`with the system in ${colorScheme}`, () => {
    test.use({ colorScheme })

    test('the theme follows it', async ({ page }) => {
      await page.goto('/')

      await expect(page.locator('html')).toHaveClass(new RegExp(colorScheme))
    })
  })
}

test('a visitor changes it from the header and it is remembered', async ({
  page,
}) => {
  await page.goto('/')

  await page.getByRole('button', { name: TOGGLE }).click()

  await expect(page.locator('html')).toHaveClass(/dark/)
  await page.reload()
  await expect(page.locator('html')).toHaveClass(/dark/)
})

test.describe('as a signed-in user', () => {
  test.use({ storageState: USER_AUTH_FILE })

  test('it changes from the menu', async ({ page }) => {
    await page.goto('/')

    await page.getByRole('button', { name: 'Menú de usuario' }).click()
    await page.getByRole('menuitemcheckbox', { name: 'Tema oscuro' }).click()

    await expect(page.locator('html')).toHaveClass(/dark/)
  })
})
