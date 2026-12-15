import { USER_AUTH_FILE } from '../tests/constants'
import { expect, test } from '../tests/fixtures'

test.use({ storageState: USER_AUTH_FILE })

test.describe('Loaning books', () => {
  let index: string

  test.beforeEach('Create fixtures', async ({ bookPage }) => {
    index = await bookPage.addBook('A example book', ['Jenny Doe'])
  })

  test.afterEach('Delete fixtures', async ({ bookPage }) => {
    await bookPage.remove(index)
  })

  test('Loan a book', async ({ catalogPage, page }) => {
    // Arrange
    await catalogPage.goto()
    // Act
    await catalogPage.loan('A example book')
    // Assert
    await catalogPage.expectStatus('A example book', 'Lo tienes tú')
    await expect(
      page
        .getByRole('region', { name: 'Tus préstamos' })
        .getByRole('link', { name: 'A example book' }),
    ).toBeVisible()
  })

  test('Return a book', async ({ catalogPage, page }) => {
    // Arrange
    await catalogPage.goto()
    await catalogPage.loan('A example book')
    // Act
    await catalogPage.return('A example book')
    // Assert
    await catalogPage.expectStatus('A example book', 'Disponible')
    await expect(
      page
        .getByRole('region', { name: 'Tus préstamos' })
        .getByRole('link', { name: 'A example book' }),
    ).toHaveCount(0)
  })
})
