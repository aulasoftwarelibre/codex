import { ADMIN_AUTH_FILE } from '../tests/constants'
import { expect, test } from '../tests/fixtures'

test.use({ storageState: ADMIN_AUTH_FILE })

test.describe('Editing a book on a phone', () => {
  let id: string

  test.beforeEach(async ({ bookPage }) => {
    id = await bookPage.addBook('A phone book', ['Jenny Doe'])
  })

  test('the panel covers the page and returns to the list', async ({
    bookPage,
    page,
  }) => {
    await page.goto('/admin/books?query=phone')
    await page.getByRole('link', { name: 'Editar A phone book' }).tap()

    const panel = page.getByRole('dialog', { name: 'Editar libro' })
    await expect(panel).toBeVisible()
    await expect(page).toHaveURL(`/admin/books?query=phone&panel=${id}`)
    await bookPage.editTitle('A phone title')
    await panel.getByRole('button', { name: 'Guardar' }).tap()

    await expect(panel).toBeHidden()
    await expect(page).toHaveURL('/admin/books?query=phone')
    expect((await bookPage.stored(id)).title).toBe('A phone title')
  })
})
