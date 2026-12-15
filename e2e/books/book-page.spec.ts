import { ADMIN_AUTH_FILE, USER_AUTH_FILE } from '../tests/constants'
import { expect, test } from '../tests/fixtures'

const TITLE = 'A example book'
const MEMBER = 'noreply@uco.es'

test.describe('Book page', () => {
  let id: string

  test.beforeEach('Create fixtures', async ({ bookPage }) => {
    id = await bookPage.addBook(TITLE, ['Jenny Doe'])
  })

  test.afterEach('Delete fixtures', async ({ bookPage }) => {
    await bookPage.remove(id)
  })

  test('The old tab addresses lead to the book page', async ({ page }) => {
    for (const tab of ['reviews', 'loans']) {
      await page.goto(`/books/${id}/${tab}`)
      await expect(page).toHaveURL(new RegExp(`/books/${id}$`))
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(TITLE)
    }
  })

  test('A book that does not exist is not found', async ({ page }) => {
    const response = await page.goto('/books/01JZZZZZZZZZZZZZZZZZZZZZZZ')

    expect(response?.status()).toBe(404)
    await expect(
      page.getByRole('heading', { name: 'No lo encontramos' }),
    ).toBeVisible()
  })

  test.describe('as a member', () => {
    test.use({ storageState: USER_AUTH_FILE })

    test('Borrow and return a book', async ({ bookPage, page }) => {
      await bookPage.open(id)

      await page.getByRole('button', { name: 'Pedir prestado' }).click()

      await expect(page.getByText('Libro marcado como prestado.')).toBeVisible()
      await expect(page.getByText('Lo tienes tú').first()).toBeVisible()
      await expect(
        page
          .getByRole('region', { name: 'Histórico de préstamos' })
          .getByText(/→ sigue prestado/),
      ).toBeVisible()

      await page.getByRole('button', { name: 'Devolver', exact: true }).click()

      await expect(page.getByText('Libro marcado como devuelto.')).toBeVisible()
      await expect(page.getByText('Disponible')).toBeVisible()
    })
  })

  test.describe('from the catalog', () => {
    test.use({ storageState: USER_AUTH_FILE })

    test('Open a borrowed book and return it', async ({
      catalogPage,
      page,
    }) => {
      await catalogPage.goto()
      await catalogPage.loan(TITLE)

      await page
        .getByRole('region', { name: 'Tus préstamos' })
        .getByRole('link', { name: TITLE })
        .click()

      await expect(page.getByRole('heading', { level: 1 })).toHaveText(TITLE)
      await page.getByRole('button', { name: 'Devolver', exact: true }).click()
      await expect(page.getByText('Libro marcado como devuelto.')).toBeVisible()
    })
  })

  test.describe('as an admin', () => {
    test.use({ storageState: ADMIN_AUTH_FILE })

    test('Return a book on the borrower behalf', async ({ bookPage, page }) => {
      await bookPage.lend(id, MEMBER)
      await bookPage.open(id)
      await expect(page.getByText('Lo tiene Jenny Doe')).toBeVisible()

      await page.getByRole('button', { name: 'Devolver en su nombre' }).click()

      await expect(page.getByText('Libro marcado como devuelto.')).toBeVisible()
      await expect(page.getByText('Disponible')).toBeVisible()
      await expect(
        page
          .getByRole('region', { name: 'Histórico de préstamos' })
          .getByText('Jenny Doe'),
      ).toBeVisible()
    })
  })
})
