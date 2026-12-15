import { ADMIN_AUTH_FILE, USER_AUTH_FILE } from '../tests/constants'
import { expect, test } from '../tests/fixtures'

test.describe('Management of books', () => {
  const ids: string[] = []

  test.beforeEach(async ({ bookPage }) => {
    ids.push(
      await bookPage.addBook(
        'Managed alpha',
        ['Ada Lovelace'],
        '9780132350884',
      ),
      await bookPage.addBook('Managed beta', ['Grace Hopper']),
    )
  })

  test.afterEach(async ({ bookPage }) => {
    await bookPage.removeAll(ids)
    ids.length = 0
  })

  test.describe('as an admin', () => {
    test.use({ storageState: ADMIN_AUTH_FILE })

    test('lists the books, filters and searches through the address', async ({
      page,
    }) => {
      await page.goto('/admin/books')

      const books = page.getByRole('grid', { name: 'Libros' })
      await expect(
        books.getByRole('row', { name: /Managed alpha/ }),
      ).toContainText('9780132350884')
      await expect(
        books.getByRole('row', { name: /Managed beta/ }),
      ).toContainText('Sin ISBN')
      await expect(page.getByRole('checkbox')).toHaveCount(0)

      await page.getByRole('radio', { name: /Prestados/ }).click()
      await expect(page).toHaveURL(/state=lent/)
      await expect(books).toHaveCount(0)

      await page.goto('/admin/books?query=hopper')
      await expect(
        books.getByRole('row', { name: /Managed beta/ }),
      ).toBeVisible()
      await expect(
        books.getByRole('row', { name: /Managed alpha/ }),
      ).toHaveCount(0)
      await expect(
        page.getByRole('searchbox', { name: 'Buscar libros' }),
      ).toHaveValue('hopper')
    })

    test('opens registering and editing in the panel', async ({ page }) => {
      await page.goto('/admin/books?state=free')

      await page.getByRole('link', { name: 'Añadir libro' }).click()
      await expect(page).toHaveURL('/admin/books?state=free&panel=new')
      await expect(
        page.getByRole('form', { name: 'Añadir libro' }),
      ).toBeVisible()

      await page.goBack()
      await page
        .getByRole('grid', { name: 'Libros' })
        .getByRole('link', { name: 'Editar Managed alpha' })
        .click()
      await expect(page).toHaveURL(`/admin/books?state=free&panel=${ids[0]}`)
      await expect(
        page.getByRole('form', { name: 'Editar libro' }).getByLabel('ISBN'),
      ).toHaveValue('9780132350884')
    })
  })

  test.describe('as someone who is not an admin', () => {
    test.use({ storageState: USER_AUTH_FILE })

    test('leaves them out', async ({ page }) => {
      await page.goto('/admin/books')

      await expect(page).not.toHaveURL(/admin/)
    })
  })
})
