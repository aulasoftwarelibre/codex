import { expect, test } from '../tests/fixtures'
import { prisma } from '../tests/helpers/prisma'
import { LoginPage } from '../tests/pages/login.page'

test.use({ storageState: { cookies: [], origins: [] } })

const EMAIL = 'leaving.member@uco.es'
const TITLE = 'Libro de quien se va'

test.describe('deleting my own account', () => {
  test.afterEach(async () => {
    await prisma.book.deleteMany({ where: { title: TITLE } })
    await prisma.user.deleteMany({ where: { email: EMAIL } })
  })

  async function signIn(page: import('@playwright/test').Page) {
    const mail = await new LoginPage(page).login(EMAIL)
    await mail.close()
  }

  test('explains that the books must be returned first', async ({ page }) => {
    await page.goto('/signin')
    await signIn(page)
    const me = await prisma.user.findUniqueOrThrow({ where: { email: EMAIL } })
    await prisma.user.update({
      data: { roles: ['ROLE_USER', 'ROLE_MEMBER'] },
      where: { id: me.id },
    })
    await prisma.book.create({
      data: {
        authors: ['Autora'],
        loan: { create: { userId: me.id } },
        state: 'LOANED',
        title: TITLE,
      },
    })

    await page.goto('/settings/profile')
    await expect(
      page.getByText(
        'Para eliminar tu cuenta tienes que haber devuelto todos tus libros.',
      ),
    ).toBeVisible()
    await page.getByRole('button', { name: 'Eliminar mi cuenta' }).click()

    const dialog = page.getByRole('alertdialog', {
      name: '¿Eliminar tu cuenta?',
    })
    await expect(dialog).toContainText('Tienes 1 préstamo abierto')
    await expect(
      dialog.getByRole('button', { name: 'Eliminar cuenta' }),
    ).toBeDisabled()
  })

  test('deletes the account, signs out, and signing in again starts from scratch', async ({
    page,
  }) => {
    await page.goto('/signin')
    await signIn(page)
    await prisma.user.update({
      data: { roles: ['ROLE_USER', 'ROLE_MEMBER'] },
      where: { email: EMAIL },
    })

    await page.goto('/settings/profile')
    await page.getByRole('button', { name: 'Eliminar mi cuenta' }).click()
    const dialog = page.getByRole('alertdialog', {
      name: '¿Eliminar tu cuenta?',
    })
    await dialog
      .getByRole('textbox', { name: 'Escribe tu correo para confirmar' })
      .fill(EMAIL)
    await dialog.getByRole('button', { name: 'Eliminar cuenta' }).click()

    await expect(page).toHaveURL('/books')
    await expect(
      page.getByRole('link', { name: 'Iniciar sesión' }),
    ).toBeVisible()
    expect(await prisma.user.findUnique({ where: { email: EMAIL } })).toBeNull()

    await page.goto('/signin')
    await signIn(page)
    const again = await prisma.user.findUniqueOrThrow({
      where: { email: EMAIL },
    })
    expect(again.roles).not.toContain('ROLE_MEMBER')
  })
})
