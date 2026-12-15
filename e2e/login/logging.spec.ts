import { expect, test } from '@playwright/test'

import { LoginPage } from '../tests/pages/login.page'

test.describe('Do login with email', () => {
  // Reset storage state for this file to avoid being authenticated
  test.use({ storageState: { cookies: [], origins: [] } })

  test.afterEach(async ({ request }) => {
    await request.delete('http://localhost:8025/api/v1/messages')
  })

  test('open login page', async ({ page }) => {
    // Arrange
    await page.goto('/')

    // Act
    await page.getByRole('link', { name: 'Iniciar sesión' }).click()

    // Assert
    await expect(page).toHaveURL('/signin')
    await expect(
      page.getByRole('heading', { name: 'Iniciar sesión' }),
    ).toBeVisible()
  })

  test('receive email login link', async ({ page, request }) => {
    // Arrange
    await page.goto('/signin')
    const email = `noreply+${Date.now()}@uco.es`

    // Act
    await page.getByPlaceholder('Introduce tu email').fill(email)
    await page.getByRole('button', { name: 'Continuar con el email' }).click()

    // Assert
    await expect(page).toHaveURL('/signin')
    await expect(
      page.getByRole('heading', { name: 'Verifica tu correo' }),
    ).toBeVisible()
    await expect(page.getByText(email, { exact: true })).toBeVisible()

    const response = await request.get(
      'http://localhost:8025/api/v1/mailbox/noreply',
    )
    expect(response.ok()).toBeTruthy()
    expect(await response.json()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ to: expect.arrayContaining([`<${email}>`]) }),
      ]),
    )
  })

  test('keeps the email out of the URL and lets the person correct it', async ({
    page,
  }) => {
    await page.goto('/signin')
    const email = `noreply+${Date.now()}@uco.es`

    await page.getByPlaceholder('Introduce tu email').fill(email)
    await page.getByRole('button', { name: 'Continuar con el email' }).click()
    await expect(
      page.getByRole('heading', { name: 'Verifica tu correo' }),
    ).toBeVisible()
    expect(page.url()).not.toContain('noreply')

    await page.getByRole('button', { name: 'Usar otro correo' }).click()

    await expect(page.getByPlaceholder('Introduce tu email')).toHaveValue(email)
  })

  test('reports an invalid email next to the field', async ({ page }) => {
    await page.goto('/signin')

    await page.getByPlaceholder('Introduce tu email').fill('not-an-email')
    await page.getByRole('button', { name: 'Continuar con el email' }).click()

    await expect(page.getByText('Introduce un correo válido.')).toBeVisible()
    await expect(page).toHaveURL('/signin')
  })

  test('signs in by opening the emailed link', async ({ page }) => {
    await page.goto('/signin')
    const loginPage = new LoginPage(page)

    const signedIn = await loginPage.login(`link${Date.now()}@uco.es`)

    await expect(
      signedIn.getByRole('button', { name: 'Menú de usuario' }),
    ).toBeVisible()
  })

  test('the old verification page leads to the sign-in', async ({ page }) => {
    await page.goto('/verify')

    await expect(page).toHaveURL('/signin')
  })

  test('lets a visitor go on to the catalog', async ({ page }) => {
    await page.goto('/signin')

    await page
      .getByRole('link', { name: 'Seguir como visitante y ver el catálogo' })
      .click()

    await expect(page).toHaveURL('/')
  })
})
