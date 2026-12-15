import type { Page } from '@playwright/test'

import { USER_AUTH_FILE } from '../tests/constants'
import { expect, test } from '../tests/fixtures'
import { prisma } from '../tests/helpers/prisma'

test.use({ storageState: USER_AUTH_FILE })

const EMAIL = 'noreply@uco.es'

const reviews = (page: Page) =>
  page.getByRole('region', { name: 'Mis reseñas' })

test.describe('My reviews in the profile', () => {
  let bookId: string

  test.beforeEach('Create fixtures', async ({ bookPage }) => {
    bookId = await bookPage.addBook('A reviewed book', ['Jenny Doe'])
    const user = await prisma.user.findUniqueOrThrow({
      where: { email: EMAIL },
    })
    await prisma.review.create({
      data: {
        bookId,
        description: 'Se lee de un tirón',
        score: 4,
        title: 'Muy bueno',
        userId: user.id,
      },
    })
  })

  test.afterEach('Delete fixtures', async ({ bookPage }) => {
    await bookPage.remove(bookId)
  })

  test('lists the review, edits it and deletes it', async ({ page }) => {
    await page.goto('/settings/profile')

    await expect(reviews(page).getByText('Muy bueno')).toBeVisible()
    await expect(
      reviews(page).getByRole('link', { name: 'A reviewed book' }),
    ).toHaveAttribute('href', `/books/${bookId}`)

    await reviews(page).getByRole('button', { name: 'Editar' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Título de la reseña').fill('Aún mejor')
    await dialog.getByRole('button', { name: 'Guardar cambios' }).click()
    await expect(reviews(page).getByText('Aún mejor')).toBeVisible()

    await reviews(page).getByRole('button', { name: 'Eliminar' }).click()
    await page
      .getByRole('alertdialog', { name: '¿Eliminar la reseña?' })
      .getByRole('button', { name: 'Eliminar' })
      .click()

    await expect(
      reviews(page).getByText('Aún no has escrito ninguna reseña.'),
    ).toBeVisible()
    expect(await prisma.review.count({ where: { bookId } })).toBe(0)
  })
})
