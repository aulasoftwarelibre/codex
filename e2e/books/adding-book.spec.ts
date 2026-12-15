import { ADMIN_AUTH_FILE } from '../tests/constants'
import { expect, test } from '../tests/fixtures'
import { prisma } from '../tests/helpers/prisma'

test.use({ storageState: ADMIN_AUTH_FILE })

const added = (title: string) =>
  prisma.book.findFirstOrThrow({
    include: { cover: { select: { bookId: true } } },
    where: { title },
  })

test.describe('Adding a book', () => {
  test('Add a new book in the panel and stay in the list', async ({
    bookPage,
    page,
  }) => {
    await page.goto('/admin/books?state=free')
    await page.getByRole('link', { name: 'Añadir libro' }).click()
    await expect(page).toHaveURL('/admin/books?state=free&panel=new')

    await bookPage.fillForm('A new book', ['Jenny Doe', 'John Doe'])
    await bookPage.submit()

    await expect(page).toHaveURL('/admin/books?state=free')
    await expect(bookPage.form).toHaveCount(0)
    await expect(
      page.getByRole('grid', { name: 'Libros' }).getByRole('row', {
        name: /A new book/,
      }),
    ).toContainText('Jenny Doe, John Doe')
  })

  test('Add a book with a cover photo', async ({ bookPage, page }) => {
    await bookPage.goto()

    await bookPage.fillForm(
      'A new book',
      ['Jenny Doe'],
      'public/images/book.jpeg',
    )
    await bookPage.submit()

    await expect(page).toHaveURL('/admin/books')
    const book = await added('A new book')
    expect(book.cover).not.toBeNull()
  })

  test('Add a book by hand with an ISBN', async ({ bookPage, page }) => {
    await bookPage.goto()

    await bookPage.fillForm('A new book', ['Jenny Doe'])
    await bookPage.editIsbn('979-10-323-0003-9')
    await bookPage.submit()

    await expect(page).toHaveURL('/admin/books')
    expect((await added('A new book')).isbn).toBe('9791032300039')
  })

  test('Looking up the ISBN of a registered book is an error', async ({
    bookPage,
    page,
  }) => {
    await bookPage.addBook('A known book', ['Jenny Doe'], '9780306406157')
    await bookPage.goto()

    await bookPage.lookupIsbn('978-0-306-40615-7')

    await expect(
      bookPage.form.getByText('Ya existe otro libro con este ISBN.'),
    ).toBeVisible()
    await expect(page).toHaveURL('/admin/books?panel=new')
  })

  test('Typing an invalid ISBN shows an error', async ({ bookPage }) => {
    await bookPage.goto()

    await bookPage.lookupIsbn('9780306406158')

    await expect(bookPage.form.getByText('El ISBN no es válido.')).toBeVisible()
  })

  test('The old page leads to the panel', async ({ bookPage, page }) => {
    await page.goto('/books/new')

    await expect(page).toHaveURL('/admin/books?panel=new')
    await expect(bookPage.form).toBeVisible()
  })
})
