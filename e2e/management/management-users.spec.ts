import { ADMIN_AUTH_FILE, USER_AUTH_FILE } from '../tests/constants'
import { expect, test } from '../tests/fixtures'
import { prisma } from '../tests/helpers/prisma'

const EMAIL = 'managed.user@example.org'

test.describe('Management of users', () => {
  test.beforeEach(async () => {
    await prisma.user.create({
      data: { email: EMAIL, name: 'Úrsula Gestionada', roles: ['ROLE_USER'] },
    })
  })

  test.afterEach(async () => {
    await prisma.user.deleteMany({ where: { email: EMAIL } })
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
      await membership.click()
      await expect(membership).toBeChecked()
      await expect(row).toContainText('Socio')
      await expect
        .poll(
          async () =>
            (await prisma.user.findUnique({ where: { email: EMAIL } }))?.roles,
        )
        .toContain('ROLE_MEMBER')

      await membership.click()
      await expect(membership).not.toBeChecked()
      await expect
        .poll(
          async () =>
            (await prisma.user.findUnique({ where: { email: EMAIL } }))?.roles,
        )
        .not.toContain('ROLE_MEMBER')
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
