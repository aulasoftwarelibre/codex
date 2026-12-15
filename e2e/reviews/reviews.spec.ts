import { ADMIN_AUTH_FILE, USER_AUTH_FILE } from '../tests/constants'
import { expect, test } from '../tests/fixtures'
import { prisma } from '../tests/helpers/prisma'

const TITLE = 'A reviewed book'

test.describe('Reviews', () => {
  let id: string

  test.beforeEach('Create fixtures', async ({ bookPage }) => {
    id = await bookPage.addBook(TITLE, ['Jenny Doe'])
  })

  test.afterEach('Delete fixtures', async ({ bookPage }) => {
    await bookPage.remove(id)
  })

  test('Visitors are invited to sign in instead of seeing the form', async ({
    bookPage,
    page,
  }) => {
    await bookPage.open(id)

    await expect(
      page.getByRole('link', { name: 'Iniciar sesión' }).last(),
    ).toBeVisible()
    await expect(page.getByLabel('Título de la reseña')).toHaveCount(0)
  })

  test.describe('as a member', () => {
    test.use({ storageState: USER_AUTH_FILE })

    test('Write, edit and delete a review', async ({ bookPage, page }) => {
      await bookPage.open(id)

      await page.getByLabel('Título de la reseña').fill('Muy bueno')
      await page.getByLabel('Descripción').fill('Se lee de un tirón')
      await page.getByRole('radio', { name: '4 de 5' }).check({ force: true })
      await page.getByRole('button', { name: 'Publicar reseña' }).click()

      await expect(page.getByText('Gracias por tu reseña.')).toBeVisible()
      await expect(
        page.getByRole('region', { name: 'Reseñas' }).getByText('Muy bueno'),
      ).toBeVisible()

      await page.reload()
      await expect(page.getByLabel('Título de la reseña')).toHaveValue(
        'Muy bueno',
      )
      await page.getByLabel('Título de la reseña').fill('Aún mejor')
      await page.getByRole('button', { name: 'Guardar cambios' }).click()

      await expect(
        page.getByRole('region', { name: 'Reseñas' }).getByText('Aún mejor'),
      ).toBeVisible()
      expect(await prisma.review.count({ where: { bookId: id } })).toBe(1)

      await page.getByRole('button', { name: 'Eliminar mi reseña' }).click()
      await expect(
        page.getByRole('alertdialog', { name: '¿Eliminar la reseña?' }),
      ).toBeVisible()
      await page
        .getByRole('alertdialog', { name: '¿Eliminar la reseña?' })
        .getByRole('button', { name: 'Eliminar' })
        .click()

      await expect(page.getByText('Reseña eliminada.')).toBeVisible()
      await expect(page.getByLabel('Título de la reseña')).toHaveValue('')
      expect(await prisma.review.count({ where: { bookId: id } })).toBe(0)
    })
  })

  test.describe('as an admin', () => {
    test.use({ storageState: ADMIN_AUTH_FILE })

    test('Delete someone else review', async ({ bookPage, page }) => {
      const author = await prisma.user.findFirstOrThrow({
        where: { email: 'noreply@uco.es' },
      })
      await prisma.review.create({
        data: {
          bookId: id,
          description: 'Opinión ajena',
          score: 3,
          title: 'De otra persona',
          userId: author.id,
        },
      })
      await bookPage.open(id)

      await page
        .getByRole('region', { name: 'Reseñas' })
        .getByRole('article')
        .getByRole('button', { name: 'Eliminar' })
        .click()
      await page
        .getByRole('alertdialog', { name: '¿Eliminar la reseña?' })
        .getByRole('button', { name: 'Eliminar' })
        .click()

      await expect(page.getByText('Reseña eliminada.')).toBeVisible()
      expect(await prisma.review.count({ where: { bookId: id } })).toBe(0)
    })
  })
})
