import {
  type APIRequestContext,
  type Browser,
  expect,
  test,
} from '@playwright/test'

import { skipPasskeyInvitation } from '../tests/helpers/sign-in'
import { LoginPage } from '../tests/pages/login.page'

const MAIL = 'http://localhost:8025/api/v1/mailbox'

const IPHONE = {
  isMobile: true,
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  viewport: { height: 844, width: 390 },
}

/** The app installed on the home screen, which shares nothing with Safari. */
async function installedApp(browser: Browser) {
  const context = await browser.newContext(IPHONE)
  await skipPasskeyInvitation(context)
  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'standalone', { value: true })
  })

  return context.newPage()
}

/** The link of the last email, opened where the test says. */
async function lastLink(request: APIRequestContext, email: string) {
  const mailbox = `${MAIL}/${email.split('@')[0]}`
  let id = ''
  await expect
    .poll(async () => {
      const messages = await (await request.get(mailbox)).json()
      id = messages.at(-1)?.id ?? ''
      return id
    })
    .not.toBe('')
  const message = await (await request.get(`${mailbox}/${id}`)).json()
  const link = String(message.body.html).match(/href="([^"]+verify[^"]+)"/)?.[1]

  return (link ?? '').replaceAll('&amp;', '&')
}

async function codeFromSafari(
  browser: Browser,
  request: APIRequestContext,
  email: string,
) {
  const safari = await browser.newContext(IPHONE)
  await skipPasskeyInvitation(safari)
  const signedIn = await safari.newPage()
  await askForLink(signedIn, email)
  await signedIn.goto(await lastLink(request, email))

  await expect(
    signedIn.getByRole('heading', { name: 'Ya has entrado' }),
  ).toBeVisible()
  await signedIn
    .getByRole('button', { name: 'Obtener un código para la app instalada' })
    .click()
  const code = await signedIn.getByText(/^\d{4} \d{4}$/).textContent()
  await signedIn.context().close()

  return code ?? ''
}

async function askForLink(
  app: Awaited<ReturnType<typeof installedApp>>,
  email: string,
) {
  await app.goto('/signin')
  await app.getByPlaceholder('Introduce tu email').fill(email)
  await app.getByRole('button', { name: 'Continuar con el email' }).click()
  await expect(
    app.getByRole('heading', { name: 'Verifica tu correo' }),
  ).toBeVisible()
}

async function typeCode(
  app: Awaited<ReturnType<typeof installedApp>>,
  code: string,
) {
  await app.getByLabel('Código para la app instalada').fill(code)
  await app.getByRole('button', { name: 'Entrar con el código' }).click()
}

test.describe('Signing in from the app installed on an iPhone', () => {
  const email = `appcode${Date.now()}@uco.es`

  test.afterEach(async ({ request }) => {
    await request.delete(`${MAIL}/${email.split('@')[0]}`)
  })

  test('the code from Safari signs in the app', async ({
    browser,
    request,
  }) => {
    const app = await installedApp(browser)
    await askForLink(app, email)

    await typeCode(app, await codeFromSafari(browser, request, email))

    await expect(
      app.getByRole('button', { name: 'Menú de usuario' }),
    ).toBeVisible()
    await app.context().close()
  })

  test('a used or wrong code is refused', async ({ browser, request }) => {
    const code = await codeFromSafari(browser, request, email)
    const first = await installedApp(browser)
    await askForLink(first, email)
    await typeCode(first, code)
    await expect(
      first.getByRole('button', { name: 'Menú de usuario' }),
    ).toBeVisible()
    await first.context().close()

    const second = await installedApp(browser)
    await askForLink(second, email)
    await typeCode(second, code)

    await expect(
      second.getByText('El código no es válido o ha caducado.', {
        exact: false,
      }),
    ).toBeVisible()
    await second.context().close()
  })

  test('a normal browser goes on to the catalog, without any code', async ({
    page,
  }) => {
    const loginPage = new LoginPage(page)
    await loginPage.goto()

    const signedIn = await loginPage.login(`appcode${Date.now()}@uco.es`)

    await expect(signedIn).toHaveURL('/books')
    await expect(
      signedIn.getByRole('button', { name: 'Menú de usuario' }),
    ).toBeVisible()
    await expect(signedIn.getByText('Ya has entrado')).toHaveCount(0)
  })
})
