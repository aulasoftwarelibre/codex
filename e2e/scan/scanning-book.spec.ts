import { USER_AUTH_FILE } from '../tests/constants'
import { expect, type Page, test } from '../tests/fixtures'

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

    async function search(page: Page, isbn: string) {
      await page.getByLabel('¿No lo lee? Escribe el ISBN').fill(isbn)
      await page.getByRole('button', { name: 'Buscar' }).click()
    }

    test('Borrow and return a book with a typed ISBN', async ({ page }) => {
      await page.goto('/scan')
      await search(page, ISBN)

      await expect(
        page.getByRole('heading', { name: 'A scanned book' }),
      ).toBeVisible()
      await expect(page.getByRole('img', { name: 'Sin reseñas' })).toBeVisible()
      await page.getByRole('button', { name: 'Pedir prestado' }).click()
      await expect(page.getByText('Libro marcado como prestado.')).toBeVisible()

      await page.getByRole('button', { name: 'Escanear otro' }).click()
      await search(page, ISBN)
      await page.getByRole('button', { name: 'Devolver', exact: true }).click()

      await expect(page.getByText('Libro marcado como devuelto.')).toBeVisible()
    })

    test('Report an ISBN that is not valid', async ({ page }) => {
      await page.goto('/scan')
      await search(page, '978013235')

      await expect(
        page.getByText(
          'El ISBN no es válido. Revisa que tenga 10 o 13 cifras.',
        ),
      ).toBeVisible()
    })
  })
})
