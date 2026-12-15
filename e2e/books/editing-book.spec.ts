import { ADMIN_AUTH_FILE } from '../tests/constants'
import { expect, test } from '../tests/fixtures'

test.use({ storageState: ADMIN_AUTH_FILE })

const ISBN = '9780306406157'

test.describe('Editing a book', () => {
  let index: string

  test.beforeEach('Create fixtures', async ({ bookPage }) => {
    index = await bookPage.addBook('A old book', ['Jenny Doe'])
  })

  test('Edit the title and authors from the list and return to it', async ({
    bookPage,
    page,
  }) => {
    await page.goto('/admin/books?query=old')
    await page
      .getByRole('grid', { name: 'Libros' })
      .getByRole('link', { name: 'Editar A old book' })
      .click()
    await expect(page).toHaveURL(`/admin/books?query=old&panel=${index}`)

    await bookPage.editTitle('A old title')
    await bookPage.editAuthors(['John Doe'])
    await bookPage.submit()

    await expect(page).toHaveURL('/admin/books?query=old')
    await expect(
      page.getByRole('grid', { name: 'Libros' }).getByRole('row', {
        name: /A old title/,
      }),
    ).toContainText('John Doe')
  })

  test('Add, correct and remove the ISBN', async ({ bookPage, page }) => {
    await bookPage.goto(index)
    await bookPage.editIsbn(ISBN)
    await bookPage.submit()
    await expect(page).toHaveURL('/admin/books')
    expect((await bookPage.stored(index)).isbn).toBe(ISBN)

    await bookPage.goto(index)
    await expect(bookPage.form.getByLabel('ISBN')).toHaveValue(ISBN)
    await bookPage.editIsbn('979-10-323-0003-9')
    await bookPage.submit()
    await expect(page).toHaveURL('/admin/books')
    expect((await bookPage.stored(index)).isbn).toBe('9791032300039')

    await bookPage.goto(index)
    await bookPage.editIsbn('')
    await bookPage.submit()
    await expect(page).toHaveURL('/admin/books')
    expect((await bookPage.stored(index)).isbn).toBeNull()
  })

  test('The ISBN of another book is an error next to the field', async ({
    bookPage,
    page,
  }) => {
    await bookPage.addBook('Another book', ['Jenny Doe'], ISBN)
    await bookPage.goto(index)

    await bookPage.editIsbn(ISBN)
    await bookPage.submit()

    await expect(
      bookPage.form.getByText('Ya existe otro libro con este ISBN.'),
    ).toBeVisible()
    await expect(page).toHaveURL(`/admin/books?panel=${index}`)
    expect((await bookPage.stored(index)).isbn).toBeNull()
  })

  test('Replace the cover of a book', async ({ bookPage, page }) => {
    await bookPage.goto(index)

    await bookPage.editCover('public/images/book.jpeg')
    await bookPage.submit()

    await expect(page).toHaveURL('/admin/books')
    expect((await bookPage.stored(index)).cover).not.toBeNull()
  })

  test('Cancel closes the panel without saving', async ({ bookPage, page }) => {
    await page.goto(`/admin/books?state=free&panel=${index}`)

    await bookPage.editTitle('Not saved')
    await bookPage.form.getByRole('button', { name: 'Cancelar' }).click()

    await expect(page).toHaveURL('/admin/books?state=free')
    expect((await bookPage.stored(index)).title).toBe('A old book')
  })

  test('The old page and the book page lead to the panel', async ({
    bookPage,
    page,
  }) => {
    await page.goto(`/books/${index}/edit`)
    await expect(page).toHaveURL(`/admin/books?panel=${index}`)
    await expect(bookPage.form.getByLabel('Título')).toHaveValue('A old book')

    await page.goto(`/books/${index}`)
    await page.getByRole('link', { name: 'Editar' }).click()
    await expect(page).toHaveURL(`/admin/books?panel=${index}`)
  })
})
