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

    test.describe('deleting a user', () => {
      const TITLE = 'Libro de Úrsula'

      test.afterEach(async () => {
        await prisma.book.deleteMany({ where: { title: TITLE } })
      })

      test('needs their email, and keeps their past loans without a name', async ({
        page,
      }) => {
        const ursula = await prisma.user.findUniqueOrThrow({
          where: { email: EMAIL },
        })
        const book = await prisma.book.create({
          data: { authors: ['Autora'], title: TITLE },
        })
        await prisma.loanRegistry.create({
          data: {
            bookId: book.id,
            finishedAt: new Date('2026-02-01T10:00:00Z'),
            startsAt: new Date('2026-01-10T10:00:00Z'),
            userId: ursula.id,
          },
        })
        await prisma.review.create({
          data: { bookId: book.id, score: 2, userId: ursula.id },
        })
        // Seen before, so that the deletion has to refresh it
        await page.goto(`/books/${book.id}`)
        await expect(
          page.getByRole('region', { name: 'Histórico de préstamos' }),
        ).toContainText('Úrsula Gestionada')

        await page.goto('/admin/users?query=ursula')
        await page
          .getByRole('button', { name: 'Editar Úrsula Gestionada' })
          .click()
        await page
          .getByRole('form', { name: 'Editar usuario' })
          .getByRole('button', { name: 'Eliminar' })
          .click()

        const dialog = page.getByRole('alertdialog', {
          name: '¿Eliminar a Úrsula Gestionada?',
        })
        const confirm = dialog.getByRole('button', {
          name: 'Eliminar usuario',
        })
        await expect(confirm).toBeDisabled()
        await dialog
          .getByRole('textbox', { name: 'Escribe su correo para confirmar' })
          .fill(EMAIL)
        await confirm.click()

        await expect(dialog).toBeHidden()
        await expect(page).not.toHaveURL(/edit=/)
        await expect
          .poll(async () => prisma.user.findUnique({ where: { email: EMAIL } }))
          .toBeNull()

        await page.goto(`/books/${book.id}`)
        const history = page.getByRole('region', {
          name: 'Histórico de préstamos',
        })
        await expect(history).toContainText('Usuario eliminado')
        await expect(history).not.toContainText('Úrsula')
        await expect(page.getByText('Todavía no hay reseñas.')).toBeVisible()
      })

      test.describe('on a phone', () => {
        test.use({ viewport: { height: 844, width: 390 } })

        test('says that a user with a book on loan cannot be deleted', async ({
          page,
        }) => {
          const ursula = await prisma.user.findUniqueOrThrow({
            where: { email: EMAIL },
          })
          await prisma.book.create({
            data: {
              authors: ['Autora'],
              loan: { create: { userId: ursula.id } },
              state: 'LOANED',
              title: TITLE,
            },
          })

          await page.goto('/admin/users?query=ursula')
          await page
            .getByRole('button', { name: 'Editar Úrsula Gestionada' })
            .click()
          await page
            .getByRole('dialog', { name: 'Úrsula Gestionada' })
            .getByRole('button', { name: 'Eliminar' })
            .click()

          const dialog = page.getByRole('alertdialog', {
            name: '¿Eliminar a Úrsula Gestionada?',
          })
          await expect(dialog).toContainText(
            'Tiene 1 préstamo abierto. Para eliminarlo, antes hay que registrar su devolución.',
          )
          await expect(
            dialog.getByRole('button', { name: 'Eliminar usuario' }),
          ).toBeDisabled()
          await dialog.getByRole('button', { name: 'Cancelar' }).click()
          await expect(dialog).toBeHidden()
          await expect(
            page.getByRole('dialog', { name: 'Úrsula Gestionada' }),
          ).toBeVisible()
        })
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
