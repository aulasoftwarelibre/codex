import { expect, test } from '../tests/fixtures'

test.describe('Search box', () => {
  for (const key of ['Control+k', 'Meta+k']) {
    test(`is focused with ${key}`, async ({ page }) => {
      // Arrange
      await page.goto('/')
      const box = page.getByRole('searchbox', { name: 'Buscar en el catálogo' })
      await expect(box).toBeVisible()
      await expect(box).not.toBeFocused()
      // Act
      await page.keyboard.press(key)
      // Assert
      await expect(box).toBeFocused()
      await expect(page.getByRole('dialog')).toHaveCount(0)
    })
  }
})
