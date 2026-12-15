import { ADMIN_AUTH_FILE } from '../tests/constants'
import { expect, test } from '../tests/fixtures'
import { prisma } from '../tests/helpers/prisma'

const MEMBER = 'lent.member@example.org'
const ISBN = '9780306406157'

test.describe('Recording a loan on a member behalf', () => {
  test.use({ storageState: ADMIN_AUTH_FILE })

  let bookId: string

  test.beforeEach(async ({ bookPage }) => {
    await prisma.user.create({
      data: {
        email: MEMBER,
        name: 'Íñigo Prestado',
        roles: ['ROLE_USER', 'ROLE_MEMBER'],
      },
    })
    bookId = await bookPage.addBook(
      'Libro para prestar',
      ['Ada Lovelace'],
      ISBN,
    )
  })

  test.afterEach(async ({ bookPage }) => {
    await prisma.loan.deleteMany({ where: { bookId } })
    await prisma.loanRegistry.deleteMany({ where: { bookId } })
    await bookPage.removeAll([bookId])
    await prisma.user.deleteMany({ where: { email: MEMBER } })
  })

  async function expectLoanOfMember() {
    const loans = await prisma.loan.findMany({
      include: { user: true },
      where: { bookId },
    })
    expect(loans.map(({ user }) => user.email)).toEqual([MEMBER])
  }

  test('picks the book by name and the member', async ({ page }) => {
    await page.goto('/admin/loans')
    await page.getByRole('link', { name: 'Registrar préstamo' }).click()

    const panel = page.getByRole('form', { name: 'Registrar préstamo' })
    await panel.getByRole('combobox', { name: 'Libro' }).fill('lovelace')
    await page.getByRole('option', { name: /Libro para prestar/ }).click()
    await panel.getByRole('button', { name: /Socio/ }).click()
    await page.getByRole('option', { name: /Íñigo Prestado/ }).click()
    await panel.getByRole('button', { name: 'Registrar' }).click()

    await expect(page.getByText('Préstamo registrado.')).toBeVisible()
    await expect(panel).toBeHidden()
    await expect(
      page
        .getByRole('grid', { name: 'Préstamos' })
        .getByRole('row', { name: /Libro para prestar/ }),
    ).toContainText('Íñigo Prestado')
    await expectLoanOfMember()
  })

  test('scans the book and returns to the panel with it chosen', async ({
    page,
  }) => {
    await page.goto('/admin/loans?panel=new')
    await page
      .getByRole('form', { name: 'Registrar préstamo' })
      .getByRole('link', { name: 'Escanear código de barras' })
      .click()

    await page.getByLabel('¿No lo lee? Escribe el ISBN').fill(ISBN)
    await page.getByRole('button', { name: 'Buscar' }).click()

    await expect(page).toHaveURL(/\/admin\/loans\?panel=new&book=/)
    const panel = page.getByRole('form', { name: 'Registrar préstamo' })
    await expect(panel.getByRole('combobox', { name: 'Libro' })).toHaveValue(
      'Libro para prestar',
    )
    await panel.getByRole('button', { name: /Socio/ }).click()
    await page.getByRole('option', { name: /Íñigo Prestado/ }).click()
    await panel.getByRole('button', { name: 'Registrar' }).click()

    await expect(page.getByText('Préstamo registrado.')).toBeVisible()
    await expectLoanOfMember()
  })
})
