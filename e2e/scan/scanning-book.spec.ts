import { ADMIN_AUTH_FILE, USER_AUTH_FILE } from '../tests/constants'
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

  test.describe('a withdrawn book', () => {
    const WITHDRAWN_ISBN = '9780132350884'
    let id: string

    test.beforeEach(async ({ bookPage }) => {
      id = await bookPage.addBook('A lost book', ['Jenny Doe'], WITHDRAWN_ISBN)
      await bookPage.withdraw(id)
    })

    test.afterEach(async ({ bookPage }) => {
      await bookPage.remove(id)
    })

    async function search(page: Page) {
      await page.goto('/scan')
      await page.getByLabel('¿No lo lee? Escribe el ISBN').fill(WITHDRAWN_ISBN)
      await page.getByRole('button', { name: 'Buscar' }).click()
    }

    test.describe('as an admin', () => {
      test.use({ storageState: ADMIN_AUTH_FILE })

      test('Restore it', async ({ bookPage, page }) => {
        await search(page)

        await expect(page.getByText('De baja', { exact: true })).toBeVisible()
        await expect(page.getByText(/Motivo: Perdido/)).toBeVisible()
        await page.getByRole('button', { name: 'Restaurar' }).click()

        await expect(page.getByText('El libro se ha restaurado.')).toBeVisible()
        expect(await bookPage.stored(id)).toMatchObject({ state: 'AVAILABLE' })
      })
    })

    test.describe('as a signed-in user', () => {
      test.use({ storageState: USER_AUTH_FILE })

      test('Is told it is not in the catalog', async ({ page }) => {
        await search(page)

        await expect(
          page.getByText('Este libro no está en el catálogo.'),
        ).toBeVisible()
        await expect(
          page.getByRole('button', { name: 'Restaurar' }),
        ).toHaveCount(0)
      })
    })
  })
})
