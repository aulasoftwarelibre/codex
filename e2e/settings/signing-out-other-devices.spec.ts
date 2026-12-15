import { expect, test } from '../tests/fixtures'
import { prisma } from '../tests/helpers/prisma'
import { skipPasskeyInvitation } from '../tests/helpers/sign-in'

test.use({ storageState: { cookies: [], origins: [] } })

const MAIL = 'http://localhost:8025/api/v1/mailbox'
const EMAIL = `devices${Date.now()}@uco.es`

async function signIn(
  context: import('@playwright/test').BrowserContext,
  request: import('@playwright/test').APIRequestContext,
) {
  const mailbox = `${MAIL}/${EMAIL.split('@')[0]}`
  await request.delete(mailbox)
  await skipPasskeyInvitation(context)
  const page = await context.newPage()
  await page.goto('/signin')
  await page.getByPlaceholder('Introduce tu email').fill(EMAIL)
  await page.getByRole('button', { name: 'Continuar con el email' }).click()
  await page.getByRole('heading', { name: 'Verifica tu correo' }).waitFor()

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
  await page.goto((link ?? '').replaceAll('&amp;', '&'))
  await page.goto('/settings/profile')
  return page
}

test.describe('signing out the other devices', () => {
  test.afterEach(async () => {
    await prisma.user.deleteMany({ where: { email: EMAIL } })
  })

  test('ends the other session and keeps this one', async ({
    browser,
    request,
  }) => {
    const here = await signIn(await browser.newContext(), request)
    const there = await signIn(await browser.newContext(), request)
    const user = await prisma.user.findUniqueOrThrow({
      where: { email: EMAIL },
    })
    expect(await prisma.session.count({ where: { userId: user.id } })).toBe(2)
    const passkey = await prisma.passkey.create({
      data: {
        backedUp: false,
        counter: 0,
        credentialID: `devices-${Date.now()}`,
        deviceType: 'singleDevice',
        publicKey: 'key',
        userId: user.id,
      },
    })

    await here
      .getByRole('button', { name: 'Cerrar sesión en los demás dispositivos' })
      .click()
    await here
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Cerrar sesiones' })
      .click()
    await expect(here.getByRole('alertdialog')).toBeHidden()

    await there.reload()
    await expect(there.getByRole('heading', { name: 'Mi perfil' })).toBeHidden()
    await here.reload()
    await expect(here.getByRole('heading', { name: 'Mi perfil' })).toBeVisible()
    expect(await prisma.session.count({ where: { userId: user.id } })).toBe(1)
    expect(
      await prisma.passkey.findUnique({ where: { id: passkey.id } }),
    ).not.toBeNull()
  })
})
