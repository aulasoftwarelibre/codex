import { expect, type Page, test } from '@playwright/test'

import { prisma } from '../tests/helpers/prisma'
import { askForLink } from '../tests/helpers/sign-in'

/** The user menu, open, which shows whose account it is. */
async function expectSignedInAs(page: Page, email: string) {
  await expect(page).toHaveURL('/books')
  await page.getByRole('button', { name: 'Menú de usuario' }).click()
  const menu = page.getByRole('dialog', { name: 'Menú de usuario' })
  await expect(menu.getByText(email)).toBeVisible()

  return menu
}

const created: string[] = []
const unique = (name: string) => {
  const email = `${name}${Date.now()}@uco.es`
  created.push(email)
  return email
}

test.describe('Signing in with the emailed link', () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test.afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { in: created } } })
  })

  test('a new person gets an account', async ({ page, request }) => {
    const email = unique('newcomer')

    await page.goto(await askForLink(page, request, email))

    await expectSignedInAs(page, email)
  })

  test('an existing user enters their account again', async ({
    browser,
    page,
    request,
  }) => {
    const email = unique('returning')
    await page.goto(await askForLink(page, request, email))
    await expectSignedInAs(page, email)

    const later = await (
      await browser.newContext({ storageState: { cookies: [], origins: [] } })
    ).newPage()
    await later.goto(await askForLink(later, request, email))

    await expectSignedInAs(later, email)
    expect(await prisma.user.count({ where: { email } })).toBe(1)
    await later.context().close()
  })

  test('someone an admin registered finds their roles', async ({
    page,
    request,
  }) => {
    const email = unique('registered')
    await prisma.user.create({
      data: {
        email,
        id: `registered${Date.now()}`,
        name: 'Registrada por admin',
        roles: ['ROLE_USER', 'ROLE_MEMBER'],
      },
    })

    await page.goto(await askForLink(page, request, email))

    const menu = await expectSignedInAs(page, email)
    await expect(menu.getByText('Registrada por admin')).toBeVisible()
    await expect(menu.getByText('Socio', { exact: true })).toBeVisible()
  })

  test('someone whose email an admin changed enters with the new one', async ({
    browser,
    page,
    request,
  }) => {
    const before = unique('oldaddress')
    const after = unique('newaddress')
    await page.goto(await askForLink(page, request, before))
    await expectSignedInAs(page, before)
    // What saving the user in Management does to a new address
    await prisma.user.update({
      data: { email: after, emailVerified: false },
      where: { email: before },
    })

    const fresh = await (
      await browser.newContext({ storageState: { cookies: [], origins: [] } })
    ).newPage()
    await fresh.goto(await askForLink(fresh, request, after))

    await expectSignedInAs(fresh, after)
    expect(await prisma.user.count({ where: { email: after } })).toBe(1)
    await fresh.context().close()
  })

  type Spoil = (page: Page, link: string, email: string) => Promise<void>
  const spoils: { name: string; spoil: Spoil }[] = [
    {
      name: 'used',
      spoil: async (page, link) => {
        await page.goto(link)
        await page.context().clearCookies()
      },
    },
    {
      name: 'expired',
      spoil: async (_page, _link, email) => {
        await prisma.verification.updateMany({
          data: { expiresAt: new Date(Date.now() - 1000) },
          where: { value: { contains: email } },
        })
      },
    },
  ]
  for (const { name, spoil } of spoils) {
    test(`a ${name} link says so and offers another`, async ({
      page,
      request,
    }) => {
      const email = unique(name)
      const link = await askForLink(page, request, email)
      await spoil(page, link, email)

      await page.goto(link)

      await expect(page).toHaveURL(/\/signin/)
      await expect(
        page.getByText('Este enlace ya se ha usado o ha caducado.'),
      ).toBeVisible()
      await page.getByPlaceholder('Introduce tu email').fill(email)
      await page.getByRole('button', { name: 'Continuar con el email' }).click()
      await expect(
        page.getByRole('heading', { name: 'Verifica tu correo' }),
      ).toBeVisible()
    })
  }
})
