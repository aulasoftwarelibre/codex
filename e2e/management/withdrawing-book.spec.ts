import { ADMIN_AUTH_FILE, USER_AUTH_FILE } from '../tests/constants'
import { expect, test } from '../tests/fixtures'

const TITLE = 'Withdrawn example'

test.describe('Withdrawing a book', () => {
  let id: string

  test.beforeEach(async ({ bookPage }) => {
    id = await bookPage.addBook(TITLE, ['Ada Lovelace'])
  })

  test.afterEach(async ({ bookPage }) => {
    await bookPage.remove(id)
  })

  test.describe('as an admin', () => {
    test.use({ storageState: ADMIN_AUTH_FILE })

    test('withdraws it from Management and restores it from "De baja"', async ({
      bookPage,
      page,
    }) => {
      await page.goto(`/admin/books?query=${encodeURIComponent(TITLE)}`)
      const books = page.getByRole('grid', { name: 'Libros' })
      const row = books.getByRole('row', { name: new RegExp(TITLE) })

      await row.getByRole('button', { name: 'Dar de baja' }).click()
      const dialog = page.getByRole('alertdialog', {
        name: `¿Dar de baja «${TITLE}»?`,
      })
      await dialog.getByRole('button', { name: /Motivo/ }).click()
      await page.getByRole('option', { name: 'Deteriorado' }).click()
      await dialog.getByLabel('Nota').fill('Se mojó')
      await dialog.getByRole('button', { name: 'Dar de baja' }).click()

      await expect(page.getByText('El libro se ha dado de baja.')).toBeVisible()
      await expect(row).toContainText('De baja')
      expect(await bookPage.stored(id)).toMatchObject({
        state: 'WITHDRAWN',
        withdrawnNote: 'Se mojó',
        withdrawnReason: 'DAMAGED',
      })

      await page.goto(`/books?query=${encodeURIComponent(TITLE)}`)
      await expect(page.getByRole('article', { name: TITLE })).toHaveCount(0)

      await page.goto('/admin/books?state=withdrawn')
      await page
        .getByRole('grid', { name: 'Libros' })
        .getByRole('row', { name: new RegExp(TITLE) })
        .getByRole('button', { name: 'Restaurar' })
        .click()

      await expect(page.getByText('El libro se ha restaurado.')).toBeVisible()
      expect((await bookPage.stored(id)).state).toBe('AVAILABLE')
      await page.goto(`/books?query=${encodeURIComponent(TITLE)}`)
      await expect(page.getByRole('article', { name: TITLE })).toBeVisible()
    })

    test('withdraws it from its page, which shows why', async ({
      bookPage,
      page,
    }) => {
      await bookPage.open(id)

      await page.getByRole('button', { name: 'Dar de baja' }).click()
      await page
        .getByRole('alertdialog')
        .getByRole('button', { name: 'Dar de baja' })
        .click()

      await expect(page.getByText('El libro se ha dado de baja.')).toBeVisible()
      await expect(page.getByText(/Motivo: Perdido\./)).toBeVisible()
      await expect(
        page.getByRole('button', { name: 'Restaurar' }),
      ).toBeVisible()
    })

    test('returns and withdraws a book on loan in one step', async ({
      bookPage,
      page,
    }) => {
      await bookPage.lend(id, 'noreply@uco.es')
      await bookPage.open(id)

      await page.getByRole('button', { name: 'Dar de baja' }).click()
      const dialog = page.getByRole('alertdialog', {
        name: 'Este libro está prestado',
      })
      await expect(dialog).toBeVisible()
      await dialog
        .getByRole('button', { name: 'Devolver y dar de baja' })
        .click()

      await expect(
        page.getByText('El libro se ha devuelto y dado de baja.'),
      ).toBeVisible()
      await expect(page.getByText(/Motivo: Perdido\./)).toBeVisible()
      expect((await bookPage.stored(id)).state).toBe('WITHDRAWN')
    })
  })

  test.describe('as someone who is not an admin', () => {
    test.use({ storageState: USER_AUTH_FILE })

    test('cannot open its page', async ({ bookPage, page }) => {
      await bookPage.withdraw(id)

      const response = await page.goto(`/books/${id}`)

      expect(response?.status()).toBe(404)
    })
  })
})
