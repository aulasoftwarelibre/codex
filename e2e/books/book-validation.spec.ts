import { ADMIN_AUTH_FILE } from '../tests/constants'
import { expect, test } from '../tests/fixtures'

test.describe.configure({ mode: 'parallel' })
test.use({ storageState: ADMIN_AUTH_FILE })

test.describe('Book validation', () => {
  test.describe('Title validation', () => {
    test('Trying to add a book without a title', async ({ bookPage, page }) => {
      // Arrange
      await bookPage.goto()
      // Act
      await bookPage.fillForm('', ['Jenny Doe'])
      await bookPage.submit()
      // Assert
      await expect(page).toHaveURL('/admin/books?panel=new')
      await expect(bookPage.form.getByLabel('Título')).toHaveAttribute(
        'aria-invalid',
        'true',
      )
    })

    test('Trying to add a book with a short title', async ({
      bookPage,
      page,
    }) => {
      // Arrange
      await bookPage.goto()
      // Act
      await bookPage.fillForm('A', ['Jenny Doe'])
      await bookPage.submit()
      // Assert
      await expect(page).toHaveURL('/admin/books?panel=new')
      await expect(page.getByText('Introduzca un título válido.')).toBeVisible()
    })
  })

  test.describe('Author validation', () => {
    test('Trying to add a book without any author', async ({
      bookPage,
      page,
    }) => {
      // Arrange
      await bookPage.goto()
      // Act
      await bookPage.fillForm('A new book', [])
      await bookPage.submit()
      // Assert
      await expect(page).toHaveURL('/admin/books?panel=new')
      await expect(bookPage.form.getByLabel('Autores')).toHaveAttribute(
        'aria-invalid',
        'true',
      )
    })

    test('Trying to add a book with a short author name', async ({
      bookPage,
      page,
    }) => {
      // Arrange
      await bookPage.goto()
      // Act
      await bookPage.fillForm('A new book', ['A'])
      await bookPage.submit()
      // Assert
      await expect(page).toHaveURL('/admin/books?panel=new')
      await expect(
        page.getByText('Introduzca un nombre de autor válido.'),
      ).toBeVisible()
    })
  })

  test.describe('Cover validation', () => {
    test('Adding a book without any cover', async ({ bookPage, page }) => {
      // Arrange
      await bookPage.goto()
      // Act
      await bookPage.fillForm('A new book', ['Jenny Doe'])
      await bookPage.submit()
      // Assert
      await expect(page).toHaveURL('/admin/books')
    })

    test('Trying to add a book with a file that is not an image', async ({
      bookPage,
      page,
    }) => {
      // Arrange
      await bookPage.goto()
      // Act
      await bookPage.fillForm('A new book', ['Jenny Doe'], 'package.json')
      await bookPage.submit()
      // Assert
      await expect(page).toHaveURL('/admin/books?panel=new')
      await expect(
        page.getByText('La portada debe ser una imagen JPEG, PNG o WebP.'),
      ).toBeVisible()
    })
  })
})
