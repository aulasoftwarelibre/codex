import {
  type APIRequestContext,
  type BrowserContext,
  expect,
  type Page,
} from '@playwright/test'

const MAIL = 'http://localhost:8025/api/v1/mailbox'

const mailbox = (email: string) => `${MAIL}/${email.split('@')[0]}`

/** The invitation to create a passkey is not what the test is about: this device said "Ahora no". */
export async function skipPasskeyInvitation(context: BrowserContext) {
  await context.addInitScript(() => {
    localStorage.setItem(
      'codex.passkey-invitation-dismissed',
      String(Date.now()),
    )
  })
}

/**
 * Asks for a link and returns the one the email carries. The passkey
 * invitation is skipped unless the test is about it.
 */
export async function askForLink(
  page: Page,
  request: APIRequestContext,
  email: string,
  { invitation = false } = {},
) {
  if (!invitation) await skipPasskeyInvitation(page.context())
  await request.delete(mailbox(email))
  await page.goto('/signin')
  await page.getByPlaceholder('Introduce tu email').fill(email)
  await page.getByRole('button', { name: 'Continuar con el email' }).click()
  await expect(
    page.getByRole('heading', { name: 'Verifica tu correo' }),
  ).toBeVisible()

  let id = ''
  await expect
    .poll(async () => {
      const messages = await (await request.get(mailbox(email))).json()
      id = messages.at(-1)?.id ?? ''
      return id
    })
    .not.toBe('')
  const message = await (await request.get(`${mailbox(email)}/${id}`)).json()
  const link = String(message.body.html).match(/href="([^"]+verify[^"]+)"/)?.[1]

  return (link ?? '').replaceAll('&amp;', '&')
}

/**
 * Chromium's virtual authenticator on this page: it keeps passkeys and
 * answers the browser's prompts at once, as if the person had confirmed.
 * Returns a function that removes it, with the passkeys it keeps.
 */
export async function addVirtualAuthenticator(page: Page) {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('WebAuthn.enable')
  const { authenticatorId } = await cdp.send(
    'WebAuthn.addVirtualAuthenticator',
    {
      options: {
        automaticPresenceSimulation: true,
        hasResidentKey: true,
        hasUserVerification: true,
        isUserVerified: true,
        protocol: 'ctap2',
        transport: 'internal',
      },
    },
  )

  return () =>
    cdp.send('WebAuthn.removeVirtualAuthenticator', { authenticatorId })
}
