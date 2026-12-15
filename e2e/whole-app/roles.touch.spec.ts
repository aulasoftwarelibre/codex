import type { Locator, Page } from '@playwright/test'

import { ADMIN_AUTH_FILE, USER_AUTH_FILE } from '../tests/constants'
import { expect, test } from '../tests/fixtures'
import { prisma } from '../tests/helpers/prisma'
import { setRoles } from '../tests/helpers/roles'

const TITLE = 'Libro para el pulgar'
const MEMBER = 'pulgar.socio@uco.es'

/**
 * On a touch screen React Aria shows the options a moment after placing them,
 * in case the keyboard moves the page. A finger taps what it sees.
 */
async function tapWhenShown(option: Locator) {
  await expect
    .poll(() =>
      option.evaluate((node) => {
        const { height, left, top, width } = node.getBoundingClientRect()
        return node.contains(
          document.elementFromPoint(left + width / 2, top + height / 2),
        )
      }),
    )
    .toBe(true)
  await option.tap()
}

const bar = (page: Page) => page.getByRole('navigation', { name: 'Navegación' })

test.describe('Each role on a phone, with touch', () => {
  let id: string

  test.beforeEach(async ({ bookPage }) => {
    id = await bookPage.addBook(TITLE, ['Ada Táctil'])
  })

  test.afterEach(async ({ bookPage }) => {
    await bookPage.remove(id)
  })

  test.describe('a visitor', () => {
    test.use({ storageState: { cookies: [], origins: [] } })

    test('reads a book and asks for a sign-in link', async ({ page }) => {
      await page.goto(`/books?query=${encodeURIComponent(TITLE)}`)
      await page.getByRole('link', { name: TITLE }).first().tap()
      await expect(page.getByRole('heading', { name: TITLE })).toBeVisible()

      await page
        .getByRole('banner')
        .getByRole('link', { name: 'Iniciar sesión' })
        .tap()
      await page.getByPlaceholder('Introduce tu email').fill('pulgar@uco.es')
      await page.getByRole('button', { name: 'Continuar con el email' }).tap()

      await expect(
        page.getByRole('heading', { name: 'Verifica tu correo' }),
      ).toBeVisible()
    })
  })

  test.describe('a user who is not a member', () => {
    test.use({ storageState: USER_AUTH_FILE })

    test.beforeEach(() => setRoles('noreply@uco.es', ['ROLE_USER']))
    test.afterEach(() =>
      setRoles('noreply@uco.es', ['ROLE_USER', 'ROLE_MEMBER']),
    )

    test('is told why they cannot borrow', async ({ catalogPage, page }) => {
      await catalogPage.goto(`query=${encodeURIComponent(TITLE)}`)

      await expect(
        page.getByText('Préstamo de libros no disponible para este usuario.'),
      ).toBeVisible()
      await expect(
        catalogPage.book(TITLE).getByRole('button', { name: 'Pedir prestado' }),
      ).toHaveCount(0)
    })
  })

  test.describe('a member', () => {
    test.use({ storageState: USER_AUTH_FILE })

    test.beforeEach(() =>
      setRoles('noreply@uco.es', ['ROLE_USER', 'ROLE_MEMBER']),
    )

    test('borrows from the catalog and returns from their loans', async ({
      catalogPage,
      page,
    }) => {
      await catalogPage.goto(`query=${encodeURIComponent(TITLE)}`)
      await catalogPage
        .book(TITLE)
        .getByRole('button', { name: 'Pedir prestado' })
        .tap()
      await expect(page.getByText('Libro marcado como prestado.')).toBeVisible()

      await bar(page).getByRole('link', { name: 'Mis préstamos' }).tap()
      await expect(page).toHaveURL('/settings/profile#mis-prestamos')
      await page
        .getByRole('region', { name: 'Mis préstamos' })
        .getByRole('button', { name: 'Devolver' })
        .tap()

      await expect(page.getByText('Libro marcado como devuelto.')).toBeVisible()
      await expect
        .poll(
          async () => (await prisma.book.findUnique({ where: { id } }))?.state,
        )
        .toBe('AVAILABLE')
    })
  })

  test.describe('an admin', () => {
    test.use({ storageState: ADMIN_AUTH_FILE })

    test.beforeEach(async () => {
      await prisma.user.create({
        data: {
          email: MEMBER,
          name: 'Pulgar Socio',
          roles: ['ROLE_USER', 'ROLE_MEMBER'],
        },
      })
    })

    test.afterEach(async () => {
      await prisma.loan.deleteMany({ where: { bookId: id } })
      await prisma.user.deleteMany({ where: { email: MEMBER } })
    })

    test('records a loan and edits a user from Management', async ({
      page,
    }) => {
      await page.goto('/')
      await bar(page).getByRole('link', { name: 'Gestión' }).tap()
      await expect(page).toHaveURL('/admin/books')

      const sections = page.getByRole('navigation', {
        name: 'Secciones de gestión',
      })
      await sections.getByRole('link', { name: 'Préstamos' }).tap()
      await page.getByRole('link', { name: 'Registrar préstamo' }).tap()
      const loan = page.getByRole('dialog', { name: 'Registrar préstamo' })
      // As a finger does: once the panel has slid in
      const book = loan.getByRole('combobox', { name: 'Libro' })
      await book.tap()
      await book.fill('pulgar')
      await tapWhenShown(page.getByRole('option', { name: new RegExp(TITLE) }))
      await loan.getByRole('button', { name: /Socio/ }).tap()
      await tapWhenShown(page.getByRole('option', { name: /Pulgar Socio/ }))
      await loan.getByRole('button', { name: 'Registrar' }).tap()
      await expect(loan).toBeHidden()
      await expect
        .poll(
          async () =>
            (await prisma.loan.findUnique({ where: { bookId: id } }))?.bookId,
        )
        .toBe(id)

      await sections.getByRole('link', { name: 'Usuarios' }).tap()
      await page.getByRole('button', { name: 'Editar Pulgar Socio' }).tap()
      const user = page.getByRole('dialog', { name: 'Pulgar Socio' })
      await expect(user).toBeVisible()
      await user.getByRole('button', { name: 'Cerrar' }).tap()
      await expect(user).toBeHidden()
    })
  })
})
