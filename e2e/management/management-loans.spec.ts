import { ADMIN_AUTH_FILE, USER_AUTH_FILE } from '../tests/constants'
import { expect, test } from '../tests/fixtures'
import { prisma } from '../tests/helpers/prisma'

test.describe('Management of loans', () => {
  const ids: string[] = []

  test.beforeEach(async ({ bookPage }) => {
    const borrower = await prisma.user.findFirstOrThrow({
      where: { roles: { has: 'ROLE_MEMBER' } },
    })
    const id = await bookPage.addBook('Long loan book', ['Ada Lovelace'])
    ids.push(id)
    await prisma.book.update({ data: { state: 'LOANED' }, where: { id } })
    await prisma.loan.create({
      data: {
        bookId: id,
        startsAt: new Date(Date.now() - 100 * 86_400_000),
        userId: borrower.id,
      },
    })
  })

  test.afterEach(async ({ bookPage }) => {
    await bookPage.removeAll(ids)
    await prisma.loan.deleteMany({ where: { bookId: { in: ids } } })
    await prisma.loanRegistry.deleteMany({ where: { bookId: { in: ids } } })
  })

  test.describe('as an admin', () => {
    test.use({ storageState: ADMIN_AUTH_FILE })

    test('returns a loan and moves it to the past ones', async ({ page }) => {
      await page.goto('/admin/loans')

      const loans = page.getByRole('grid', { name: 'Préstamos' })
      const row = loans.getByRole('row', { name: /Long loan book/ })
      await expect(row).toContainText('100 días')

      await row.getByRole('button', { name: 'Devolver' }).click()

      await expect(page.getByText('Libro marcado como devuelto.')).toBeVisible()
      await expect(row).toHaveCount(0)

      await page.getByRole('radio', { name: /Histórico/ }).click()
      await expect(page).toHaveURL(/tab=past/)
      await expect(
        loans.getByRole('row', { name: /Long loan book/ }),
      ).toBeVisible()
    })
  })

  test.describe('as someone who is not an admin', () => {
    test.use({ storageState: USER_AUTH_FILE })

    test('leaves them out', async ({ page }) => {
      await page.goto('/admin/loans')

      await expect(page).not.toHaveURL(/admin/)
    })
  })
})
