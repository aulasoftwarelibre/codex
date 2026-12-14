import { USER_AUTH_FILE } from '../tests/constants'
import { expect, test } from '../tests/fixtures'

test.use({ storageState: USER_AUTH_FILE })

test.describe('Loaning books', () => {
  let index: string

  test.beforeEach('Create fixtures', async ({ bookPage }) => {
    index = await bookPage.addBook(
      'A example book',
      ['Jenny Doe'],
      'http://localhost:3100/images/book.jpeg',
    )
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
    await expect(
      page.getByRole('listitem', { name: 'A example book' }).getByRole('link'),
    ).toHaveClass(/border-t-zinc-600/)
  })

  test('Return a book', async ({ catalogPage, page }) => {
    // Arrange
    await catalogPage.goto()
    await catalogPage.loan('A example book')
    // Act
    await catalogPage.return('A example book')
    // Assert
    await expect(
      page.getByRole('listitem', { name: 'A example book' }).getByRole('link'),
    ).toHaveClass(/border-t-green-600/)
  })
})
