import { USER_AUTH_FILE } from '../tests/constants'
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

  test('Search a book', async ({ catalogPage, page }) => {
    // Arrange
    await page.goto('/')
    const box = page.getByRole('searchbox', { name: 'Buscar en el catálogo' })
    // Act
    await box.fill('example')
    await box.press('Enter')
    // Assert
    await expect(page).toHaveURL('/books?query=example')
    await expect(catalogPage.book('A example book')).toBeVisible()
    await expect(catalogPage.book('A listed book')).toHaveCount(0)
    await expect(box).toHaveValue('example')
  })

  test('Lead an old search link to the catalog', async ({
    catalogPage,
    page,
  }) => {
    // Arrange
    // Act
    await page.goto('/search?query=example')
    // Assert
    await expect(page).toHaveURL('/books?query=example')
    await expect(catalogPage.book('A example book')).toBeVisible()
  })

  test('Search as you type, filter and reload the same catalog', async ({
    catalogPage,
    page,
  }) => {
    // Arrange
    await catalogPage.goto()
    const box = page.getByRole('searchbox', { name: 'Buscar en el catálogo' })
    // Act
    await box.fill('example')
    await expect(page).toHaveURL('/books?query=example')
    await page.getByRole('radio', { name: /Disponibles/ }).click()
    // Assert
    await expect(page).toHaveURL('/books?query=example&state=free')
    await page.reload()
    await expect(box).toHaveValue('example')
    await expect(page.getByRole('radio', { name: /Disponibles/ })).toBeChecked()
    await expect(catalogPage.book('A example book')).toBeVisible()
    await expect(catalogPage.book('A listed book')).toHaveCount(0)
  })

  test('Filter and reload the same catalog', async ({ catalogPage, page }) => {
    // Arrange
    await catalogPage.goto()
    // Act
    await page.getByRole('radio', { name: /Prestados/ }).click()
    // Assert
    await expect(page).toHaveURL('/books?state=lent')
    await page.reload()
    await expect(page.getByRole('radio', { name: /Prestados/ })).toBeChecked()
    await expect(page.getByText('Ningún libro coincide')).toBeVisible()
  })
})

test.describe('Searching books as a user', () => {
  test.use({ storageState: USER_AUTH_FILE })

  test('Remove the filters when nothing matches', async ({
    catalogPage,
    page,
  }) => {
    // Arrange
    await catalogPage.goto('query=nothing-like-this')
    // Act
    await page.getByRole('button', { name: 'Quitar filtros' }).click()
    // Assert
    await expect(page).toHaveURL('/books')
  })
})
