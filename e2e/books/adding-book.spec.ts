import { ADMIN_AUTH_FILE } from '../tests/constants'
import { expect, test } from '../tests/fixtures'
import { prisma } from '../tests/helpers/prisma'

test.use({ storageState: ADMIN_AUTH_FILE })

test.describe('Adding a book', () => {
  test('Add a new book with an author', async ({ bookPage, page }) => {
    // Arrange
    await bookPage.goto()
    // Act
    await bookPage.fillForm('A new book', ['Jenny Doe'])
    await bookPage.submit()
    // Assert
    await expect(page).toHaveURL(/books\/[\dA-Z]{26}/)
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'A new book',
    )
  })

  test('Add a book with several authors', async ({ bookPage, page }) => {
    // Arrange
    await bookPage.goto()
    // Act
    await bookPage.fillForm('A new book', ['Jenny Doe', 'John Doe'])
    await bookPage.submit()
    // Assert
    await expect(page).toHaveURL(/books\/[\dA-Z]{26}/)
    await expect(page.getByRole('region', { name: 'Libro' })).toContainText(
      'Jenny Doe, John Doe',
    )
  })

  test('Add a book with a cover photo', async ({ bookPage, page }) => {
    // Arrange
    await bookPage.goto()
    // Act
    await bookPage.fillForm(
      'A new book',
      ['Jenny Doe'],
      'public/images/book.jpeg',
    )
    await bookPage.submit()
    // Assert
    await expect(page).toHaveURL(/books\/[\dA-Z]{26}/)
    const id = /books\/([\dA-Z]{26})/.exec(page.url())![1]!
    await bookPage.expectStoredCover('A new book', id)
  })

  test('Typing the ISBN of a registered book leads to it', async ({
    bookPage,
    page,
  }) => {
    // Arrange
    const id = await bookPage.addBook(
      'A known book',
      ['Jenny Doe'],
      '9780306406157',
    )
    await bookPage.goto()
    // Act
    await bookPage.lookupIsbn('978-0-306-40615-7')
    // Assert
    await expect(page).toHaveURL(new RegExp(`/books/${id}$`))
    await bookPage.remove(id)
  })

  test('Typing an invalid ISBN shows an error', async ({ bookPage, page }) => {
    // Arrange
    await bookPage.goto()
    // Act
    await bookPage.lookupIsbn('9780306406158')
    // Assert
    await expect(page.getByText('El ISBN no es válido.')).toBeVisible()
  })

  test('Add a book by hand with an ISBN', async ({ bookPage, page }) => {
    // Arrange
    await bookPage.goto()
    // Act
    await bookPage.fillForm('A new book', ['Jenny Doe'])
    await page.getByPlaceholder('ISBN').last().fill('9791032300039')
    await bookPage.submit()
    // Assert
    await expect(page).toHaveURL(/books\/[\dA-Z]{26}/)
    await prisma.book.deleteMany({ where: { isbn: '9791032300039' } })
  })
})
