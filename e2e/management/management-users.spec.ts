import { ADMIN_AUTH_FILE, USER_AUTH_FILE } from '../tests/constants'
import { expect, test } from '../tests/fixtures'
import { prisma } from '../tests/helpers/prisma'
import { LoginPage } from '../tests/pages/login.page'

const EMAIL = 'managed.user@example.org'
const MOVED = 'moved.user@example.org'
const REGISTERED = 'registered.user@uco.es'

test.describe('Management of users', () => {
  test.beforeEach(async () => {
    await prisma.user.create({
      data: { email: EMAIL, name: 'Úrsula Gestionada', roles: ['ROLE_USER'] },
    })
  })

  test.afterEach(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: [EMAIL, MOVED, REGISTERED] } },
    })
  })

  test.describe('as an admin', () => {
    test.use({ storageState: ADMIN_AUTH_FILE })

    test('searches through the address and grants and withdraws membership', async ({
      page,
    }) => {
      await page.goto('/admin/users')
      await page
        .getByRole('searchbox', { name: 'Buscar usuarios' })
        .fill('ursula')
      await expect(page).toHaveURL(/query=ursula/)

      const users = page.getByRole('grid', { name: 'Usuarios' })
      const row = users.getByRole('row', { name: /Úrsula Gestionada/ })
      await expect(row).toContainText('Sin rol')

      const membership = row.getByRole('switch', {
        name: 'Socio: Úrsula Gestionada',
      })
      await membership.click({ force: true })
      await expect(membership).toBeChecked()
      await expect(row).toContainText('Socio')
      await expect
        .poll(
          async () =>
            (await prisma.user.findUnique({ where: { email: EMAIL } }))?.roles,
        )
        .toContain('ROLE_MEMBER')

      await membership.click({ force: true })
      await expect(membership).not.toBeChecked()
      await expect
        .poll(
          async () =>
            (await prisma.user.findUnique({ where: { email: EMAIL } }))?.roles,
        )
        .not.toContain('ROLE_MEMBER')
    })

    test('edits the name, the email and the roles in the side panel', async ({
      page,
    }) => {
      await page.goto('/admin/users?query=ursula')

      await page
        .getByRole('grid', { name: 'Usuarios' })
        .getByRole('button', { name: 'Editar Úrsula Gestionada' })
        .click()
      await expect(page).toHaveURL(/edit=/)

      const panel = page.getByRole('form', { name: 'Editar usuario' })
      await panel
        .getByRole('textbox', { name: 'Nombre' })
        .fill('Úrsula Editada')
      await panel.getByRole('textbox', { name: 'Correo' }).fill(MOVED)
      await panel.getByRole('switch', { name: 'Socio' }).press('Space')
      await panel.getByRole('switch', { name: 'Administrador' }).press('Space')
      await panel.getByRole('button', { name: 'Guardar' }).click()

      await expect(panel).toBeHidden()
      await expect(page).not.toHaveURL(/edit=/)
      await expect
        .poll(async () => prisma.user.findUnique({ where: { email: MOVED } }))
        .toMatchObject({
          name: 'Úrsula Editada',
          roles: ['ROLE_USER', 'ROLE_MEMBER', 'ROLE_ADMIN'],
        })
    })

    test.describe('on a phone', () => {
      test.use({ viewport: { height: 844, width: 390 } })

      test('refuses an email that another user has', async ({ page }) => {
        await page.goto('/admin/users?query=ursula')

        await page
          .getByRole('button', { name: 'Editar Úrsula Gestionada' })
          .click()

        const panel = page.getByRole('dialog', { name: 'Úrsula Gestionada' })
        await panel
          .getByRole('textbox', { name: 'Correo' })
          .fill('ADMIN@uco.es')
        await panel.getByRole('button', { name: 'Guardar' }).click()

        await expect(panel.getByRole('alert')).toHaveText(
          'Ya hay otro usuario con este correo.',
        )
        await panel.getByRole('button', { name: 'Cancelar' }).click()
        await expect(panel).toBeHidden()
        expect(
          (await prisma.user.findUnique({ where: { email: EMAIL } }))?.name,
        ).toBe('Úrsula Gestionada')
      })
    })

    test('registers a user, who signs in with the usual link and finds the roles', async ({
      browser,
      page,
    }) => {
      test.slow()
      await page.goto('/admin/users')

      await page.getByRole('link', { name: 'Añadir usuario' }).click()
      await expect(page).toHaveURL(/edit=new/)
      const panel = page.getByRole('form', { name: 'Añadir usuario' })
      await panel
        .getByRole('textbox', { name: 'Nombre' })
        .fill('Rita Registrada')
      await panel.getByRole('textbox', { name: 'Correo' }).fill(REGISTERED)
      await panel.getByRole('switch', { name: 'Socio' }).press('Space')
      await panel.getByRole('button', { name: 'Guardar' }).click()

      await expect(panel).toBeHidden()
      await expect(page).not.toHaveURL(/edit=/)
      await page
        .getByRole('searchbox', { name: 'Buscar usuarios' })
        .fill('registered.user')
      await expect(
        page
          .getByRole('grid', { name: 'Usuarios' })
          .getByRole('row', { name: /Rita Registrada/ }),
      ).toContainText('Socio')

      const visitor = await browser.newContext({
        storageState: { cookies: [], origins: [] },
      })
      const visitorPage = await visitor.newPage()
      await visitorPage.goto('/signin')
      const signedIn = await new LoginPage(visitorPage).login(REGISTERED)
      await signedIn.getByRole('button', { name: 'Menú de usuario' }).click()
      await expect(signedIn.getByText('Rita Registrada')).toBeVisible()
      await expect(signedIn.getByText('Socio', { exact: true })).toBeVisible()
      await visitor.close()
    })

    test('refuses to register an email that already exists, ignoring capitals', async ({
      page,
    }) => {
      await page.goto('/admin/users?edit=new')

      const panel = page.getByRole('form', { name: 'Añadir usuario' })
      await panel
        .getByRole('textbox', { name: 'Correo' })
        .fill(EMAIL.toUpperCase())
      await panel.getByRole('button', { name: 'Guardar' }).click()

      await expect(panel.getByRole('alert')).toHaveText(
        'Ya hay otro usuario con este correo.',
      )
    })

    test('filters by role through the address', async ({ page }) => {
      await page.goto('/admin/users')

      await page.getByRole('radio', { name: /Sin rol/ }).click()

      await expect(page).toHaveURL(/role=none/)
      await expect(
        page
          .getByRole('grid', { name: 'Usuarios' })
          .getByRole('row', { name: /Úrsula Gestionada/ }),
      ).toBeVisible()
    })
  })

  test.describe('as someone who is not an admin', () => {
    test.use({ storageState: USER_AUTH_FILE })

    test('leaves them out', async ({ page }) => {
      await page.goto('/admin/users')

      await expect(page).not.toHaveURL(/admin/)
    })
  })
})
