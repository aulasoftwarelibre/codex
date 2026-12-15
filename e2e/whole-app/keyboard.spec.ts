import type { Locator, Page } from '@playwright/test'

import { ADMIN_AUTH_FILE, USER_AUTH_FILE } from '../tests/constants'
import { expect, test } from '../tests/fixtures'
import { prisma } from '../tests/helpers/prisma'
import { setRoles } from '../tests/helpers/roles'

/**
 * Presses Tab until the target has the focus. Inside a table, which is
 * entered once, the arrows move between its cells.
 */
async function tabTo(page: Page, target: Locator, backwards = false) {
  for (let presses = 0; presses < 80; presses++) {
    const where = await target.evaluate((node) => {
      if (node === document.activeElement) return 'there'
      const grid = node.closest('[role=grid]')
      return grid?.contains(document.activeElement) ? 'grid' : 'away'
    })
    if (where === 'there') return
    const key = backwards ? 'Shift+Tab' : 'Tab'
    await page.keyboard.press(where === 'grid' ? 'ArrowRight' : key)
  }
  throw new Error(`The keyboard never reached ${target}`)
}

const TITLE = 'Teclado y nada más'

test.describe('The whole app with the keyboard alone', () => {
  let id: string

  test.beforeEach(async ({ bookPage }) => {
    id = await bookPage.addBook(TITLE, ['Ada Teclado'])
  })

  test.afterEach(async ({ bookPage }) => {
    await bookPage.remove(id)
  })

  test.describe('as a visitor', () => {
    test.use({ storageState: { cookies: [], origins: [] } })

    test('asks for a sign-in link', async ({ page }) => {
      await page.goto('/')

      await tabTo(
        page,
        page.getByRole('banner').getByRole('link', { name: 'Iniciar sesión' }),
      )
      await page.keyboard.press('Enter')
      await expect(page).toHaveURL('/signin')
      await tabTo(page, page.getByPlaceholder('Introduce tu email'))
      await page.keyboard.type(`keyboard${Date.now()}@uco.es`)
      await page.keyboard.press('Enter')

      await expect(
        page.getByRole('heading', { name: 'Verifica tu correo' }),
      ).toBeVisible()
    })

    test('switches the theme', async ({ page }) => {
      await page.emulateMedia({ colorScheme: 'light' })
      await page.goto('/')

      await tabTo(
        page,
        page.getByRole('button', { name: 'Cambiar entre tema claro y oscuro' }),
      )
      await page.keyboard.press('Enter')

      await expect(page.locator('html')).toHaveClass(/dark/)
    })
  })

  test.describe('as a member', () => {
    test.use({ storageState: USER_AUTH_FILE })

    test.beforeEach(() =>
      setRoles('noreply@uco.es', ['ROLE_USER', 'ROLE_MEMBER']),
    )

    test('searches, borrows and returns a book', async ({
      catalogPage,
      page,
    }) => {
      await page.goto('/')

      await page.keyboard.press('ControlOrMeta+k')
      await page.keyboard.type(TITLE)
      await page.keyboard.press('Enter')
      await expect(page).toHaveURL(/query=/)
      const book = catalogPage.book(TITLE)
      await tabTo(page, book.getByRole('button', { name: 'Pedir prestado' }))
      await page.keyboard.press('Enter')

      await expect(page.getByText('Libro marcado como prestado.')).toBeVisible()
      const giveBack = book.getByRole('button', { name: 'Devolver' })
      await tabTo(page, giveBack, true)
      await page.keyboard.press('Enter')
      await expect(page.getByText('Libro marcado como devuelto.')).toBeVisible()
    })

    test('opens their profile from the user menu', async ({ page }) => {
      await page.goto('/')

      await tabTo(page, page.getByRole('button', { name: 'Menú de usuario' }))
      await page.keyboard.press('Enter')
      await expect(
        page.getByRole('menuitem', { name: 'Mi perfil' }),
      ).toBeFocused()
      await page.keyboard.press('Enter')

      await expect(page).toHaveURL('/settings/profile')
    })

    test('writes a review from the book page', async ({ page }) => {
      await page.goto(`/books/${id}`)

      await tabTo(page, page.getByRole('radio', { name: '5 de 5' }))
      await page.keyboard.press('ArrowLeft')
      await expect(page.getByRole('radio', { name: '4 de 5' })).toBeChecked()
      await page.keyboard.press('Tab')
      await page.keyboard.type('Con el teclado')
      await page.keyboard.press('Tab')
      await page.keyboard.type('Se escribe, se puntúa y se publica sin ratón.')
      await tabTo(page, page.getByRole('button', { name: 'Publicar reseña' }))
      await page.keyboard.press('Enter')

      await expect
        .poll(() => prisma.review.findFirst({ where: { bookId: id } }))
        .toMatchObject({ score: 4, title: 'Con el teclado' })
    })
  })

  test.describe('as an admin', () => {
    test.use({ storageState: ADMIN_AUTH_FILE })

    test('edits a book in the panel and closes it with Escape', async ({
      bookPage,
      page,
    }) => {
      await page.goto(`/admin/books?query=${encodeURIComponent(TITLE)}`)

      await tabTo(page, page.getByRole('link', { name: `Editar ${TITLE}` }))
      await page.keyboard.press('Enter')
      const panel = page.getByRole('form', { name: 'Editar libro' })
      await expect(panel).toBeVisible()
      await tabTo(page, panel.getByLabel('Título'))
      await page.keyboard.press('ControlOrMeta+a')
      await page.keyboard.type(`${TITLE} bis`)
      await tabTo(page, panel.getByRole('button', { name: 'Guardar' }))
      await page.keyboard.press('Enter')
      await expect(panel).toBeHidden()
      await expect
        .poll(async () => (await bookPage.stored(id)).title)
        .toBe(`${TITLE} bis`)

      await tabTo(
        page,
        page.getByRole('link', { name: `Editar ${TITLE} bis` }),
        true,
      )
      await page.keyboard.press('Enter')
      await expect(panel).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(panel).toBeHidden()
    })

    test('withdraws a book through its dialog', async ({ bookPage, page }) => {
      await page.goto(`/admin/books?query=${encodeURIComponent(TITLE)}`)

      await tabTo(page, page.getByRole('button', { name: 'Dar de baja' }))
      await page.keyboard.press('Enter')
      const dialog = page.getByRole('alertdialog')
      await expect(dialog).toBeVisible()
      await tabTo(page, dialog.getByRole('button', { name: 'Dar de baja' }))
      await page.keyboard.press('Enter')

      await expect(page.getByText('El libro se ha dado de baja.')).toBeVisible()
      await expect
        .poll(async () => (await bookPage.stored(id)).state)
        .toBe('WITHDRAWN')
    })

    test('moves between the sections of Management', async ({ page }) => {
      await page.goto('/admin/books')
      const sections = page.getByRole('navigation', {
        name: 'Secciones de gestión',
      })

      await expect(sections.getByRole('link')).toHaveText([
        'Libros',
        'Usuarios',
        'Préstamos',
      ])
      await tabTo(page, sections.getByRole('link', { name: 'Usuarios' }))
      await page.keyboard.press('Enter')
      await expect(page).toHaveURL('/admin/users')
    })
  })
})
