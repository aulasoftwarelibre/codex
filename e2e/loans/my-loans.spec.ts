import type { Page } from '@playwright/test'

import { USER_AUTH_FILE } from '../tests/constants'
import { expect, test } from '../tests/fixtures'
import { prisma } from '../tests/helpers/prisma'
import { setRoles } from '../tests/helpers/roles'

test.use({ storageState: USER_AUTH_FILE })

const EMAIL = 'noreply@uco.es'

const loans = (page: Page) =>
  page.getByRole('region', { name: 'Mis préstamos' })

async function lend(bookId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { email: EMAIL } })
  await prisma.book.update({ data: { state: 'LOANED' }, where: { id: bookId } })
  await prisma.loan.create({
    data: {
      bookId,
      startsAt: new Date('2026-11-27T12:00:00Z'),
      userId: user.id,
    },
  })
}

test.describe('My loans in the profile', () => {
  let bookId: string

  test.beforeEach('Create fixtures', async ({ bookPage }) => {
    bookId = await bookPage.addBook('A borrowed book', ['Jenny Doe'])
    await lend(bookId)
  })

  test.afterEach(async () => {
    await prisma.loanRegistry.deleteMany({ where: { bookId } })
    await setRoles(EMAIL, ['ROLE_USER', 'ROLE_MEMBER'])
  })

  test('lists the open loans and the menu counts them', async ({ page }) => {
    await page.goto('/settings/profile')

    await expect(
      loans(page).getByRole('link', { name: 'A borrowed book' }),
    ).toBeVisible()
    await expect(loans(page)).toContainText('desde el 27 de noviembre')
    await expect(loans(page).getByText('1 abierto')).toBeVisible()

    await page.getByRole('button', { name: 'Menú de usuario' }).click()
    await expect(
      page.getByRole('menuitem', { name: 'Mis préstamos 1' }),
    ).toBeVisible()
  })

  test('returns a book from the profile', async ({ page }) => {
    await page.goto('/settings/profile')

    await loans(page).getByRole('button', { name: 'Devolver' }).click()

    await expect(
      loans(page).getByText('No tienes ningún libro prestado.'),
    ).toBeVisible()
    await expect(loans(page)).toContainText('Has devuelto 1 libro.')

    await loans(page).getByRole('button', { name: 'Ver histórico' }).click()
    await expect(
      loans(page).getByRole('link', { name: 'A borrowed book' }),
    ).toBeVisible()
  })

  test('someone who lost the membership still returns the book', async ({
    page,
  }) => {
    await setRoles(EMAIL, ['ROLE_USER'])
    await page.goto('/settings/profile')

    await loans(page).getByRole('button', { name: 'Devolver' }).click()

    await expect(
      loans(page).getByText('No tienes ningún libro prestado.'),
    ).toBeVisible()
  })
})
