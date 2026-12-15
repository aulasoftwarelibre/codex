import { USER_AUTH_FILE } from '../tests/constants'
import { expect, test } from '../tests/fixtures'

const ISBN = '9780306406157'

test.describe('Scanning books', () => {
  test.describe('as a visitor', () => {
    test.use({ storageState: { cookies: [], origins: [] } })

    test('Cannot scan', async ({ page }) => {
      await page.goto('/scan')

      await expect(page).toHaveURL(/\/signin/)
    })
  })

  test.describe('as a signed-in user', () => {
    test.use({ storageState: USER_AUTH_FILE })

    test.beforeEach(async ({ bookPage }) => {
      await bookPage.addBook('A scanned book', ['Jenny Doe'], ISBN)
    })

    test('Borrow and return a book with a typed ISBN', async ({ page }) => {
      await page.goto('/scan')
      await page.getByRole('main').getByPlaceholder('ISBN').fill(ISBN)
      await page.getByRole('button', { name: 'Buscar' }).click()

      await expect(page.getByText('A scanned book')).toBeVisible()
      await page.getByRole('button', { name: 'Pedir prestado' }).click()
      await expect(page.getByText('Libro marcado como prestado.')).toBeVisible()

      await page.getByRole('button', { name: 'Escanear otro' }).click()
      await page.getByRole('main').getByPlaceholder('ISBN').fill(ISBN)
      await page.getByRole('button', { name: 'Buscar' }).click()
      await page.getByRole('button', { name: 'Devolver' }).click()

      await expect(page.getByText('Libro marcado como devuelto.')).toBeVisible()
    })
  })
})
