import { USER_AUTH_FILE } from '../tests/constants'
import { expect, test } from '../tests/fixtures'

test.use({ storageState: USER_AUTH_FILE })

test.describe('open settings page', () => {
  test('open from main menu', async ({ page }) => {
    // Arrange
    await page.goto('/')

    // Act
    await page.getByRole('button', { name: 'Menú de usuario' }).click()
    await page.getByRole('menuitem', { name: 'Mi perfil' }).click()

    // Assert
    await expect(page).toHaveURL('/settings/profile')
    await expect(page.locator('body')).toHaveText(/Ajustes de usuario/)
  })
})
