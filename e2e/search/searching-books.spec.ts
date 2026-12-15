import { expect, test } from '../tests/fixtures'

test.describe('Searching books', () => {
  const index: string[] = []

  test.beforeEach('Create fixtures', async ({ bookPage }) => {
    index.push(
      await bookPage.addBook('A listed book', ['Jenny Doe']),
      await bookPage.addBook('A example book', ['Jenny Doe']),
    )
  })

  test.afterEach('Delete fixtures', async ({ bookPage }) => {
    await bookPage.removeAll(index)
  })

  test('Search a book', async ({ page }) => {
    // Arrange
    await page.goto('/')
    const box = page.getByRole('searchbox', { name: 'Buscar en el catálogo' })
    // Act
    await box.fill('example')
    await box.press('Enter')
    // Assert
    await expect(page).toHaveURL('/search?query=example')
    await expect(
      page.getByRole('listitem', { name: 'A example book' }),
    ).toBeVisible()
    await expect(
      page.getByRole('listitem', { name: 'A listed book' }),
    ).toHaveCount(0)
    await expect(box).toHaveValue('example')
  })

  test('Show search page', async ({ page }) => {
    // Arrange
    // Act
    await page.goto('/search?query=example')
    // Assert
    await expect(
      page.getByRole('heading', {
        name: '1 resultado para la búsqueda:',
      }),
    ).toBeVisible()
  })
})
