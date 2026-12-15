import { expect, type Page, test } from '@playwright/test'

import { prisma } from '../tests/helpers/prisma'
import { setRoles } from '../tests/helpers/roles'
import { addVirtualAuthenticator, askForLink } from '../tests/helpers/sign-in'

const created: string[] = []
const unique = (name: string) => {
  const email = `${name}${Date.now()}@uco.es`
  created.push(email)
  return email
}

const passkeys = (page: Page) =>
  page.getByRole('list', { name: 'Tus llaves de acceso' }).getByRole('listitem')

async function addPasskey(page: Page) {
  await page.getByRole('button', { name: 'Añadir llave' }).click()
  await expect(page.getByText('Llave de acceso añadida')).toBeVisible()
}

async function expectSignedInAs(page: Page, email: string) {
  await expect(page).toHaveURL('/books')
  await page.getByRole('button', { name: 'Menú de usuario' }).click()
  await expect(
    page.getByRole('dialog', { name: 'Menú de usuario' }).getByText(email),
  ).toBeVisible()
}

test.describe('Signing in with a passkey', () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test.afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { in: created } } })
  })

  test('adds passkeys from the profile and signs in with one, without the email', async ({
    page,
    request,
  }) => {
    const email = unique('passkey')
    await page.goto(await askForLink(page, request, email))
    await expect(page).toHaveURL('/books')
    await page.goto('/settings/profile')
    const section = page.getByRole('region', { name: 'Llaves de acceso' })
    await expect(
      section.getByText('Aún no tienes ninguna llave de acceso.'),
    ).toBeVisible()

    const removeFirst = await addVirtualAuthenticator(page)
    await addPasskey(page)
    await expect(passkeys(page)).toHaveCount(1)
    await expect(passkeys(page).first()).toContainText('Chrome en ')
    await expect(passkeys(page).first()).toContainText('Añadida el ')
    // Another device: an authenticator refuses a second passkey for the same account
    await removeFirst()
    await addVirtualAuthenticator(page)
    await addPasskey(page)
    await expect(passkeys(page)).toHaveCount(2)

    await page.context().clearCookies()
    await page.goto('/signin')
    await page
      .getByRole('button', { name: 'Entrar con llave de acceso' })
      .click()

    await expectSignedInAs(page, email)
  })

  test('renames a passkey, then removes it and can no longer sign in with it', async ({
    page,
    request,
  }) => {
    const email = unique('managepasskey')
    await page.goto(await askForLink(page, request, email))
    await expect(page).toHaveURL('/books')
    await page.goto('/settings/profile')
    await addVirtualAuthenticator(page)
    await addPasskey(page)
    await expect(passkeys(page).first()).toContainText('Nunca usada')

    await page.context().clearCookies()
    await page.goto('/signin')
    await page
      .getByRole('button', { name: 'Entrar con llave de acceso' })
      .click()
    await expectSignedInAs(page, email)
    await page.goto('/settings/profile')
    await expect(passkeys(page).first()).toContainText('Último uso el ')

    await page.getByRole('button', { name: /^Renombrar / }).click()
    await page
      .getByRole('alertdialog')
      .getByRole('textbox', { name: 'Nombre' })
      .fill('Portátil del aula')
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Guardar' })
      .click()
    await expect(passkeys(page).first()).toContainText('Portátil del aula')
    await page.reload()
    await expect(passkeys(page).first()).toContainText('Portátil del aula')

    await page.getByRole('button', { name: /^Eliminar Portátil/ }).click()
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Eliminar' })
      .click()
    await expect(passkeys(page)).toHaveCount(0)
    await expect(
      page.getByText('Aún no tienes ninguna llave de acceso.'),
    ).toBeVisible()

    await page.context().clearCookies()
    await page.goto('/signin')
    await page
      .getByRole('button', { name: 'Entrar con llave de acceso' })
      .click()
    await expect(
      page.getByText(
        'No se ha podido entrar con la llave de acceso. Vuelve a intentarlo o usa el enlace por correo.',
      ),
    ).toBeVisible()
  })

  test('signs in from the email field, where the browser offers the passkey', async ({
    page,
    request,
  }) => {
    const email = unique('autofill')
    await page.goto(await askForLink(page, request, email))
    await page.goto('/settings/profile')
    await addVirtualAuthenticator(page)
    await addPasskey(page)

    await page.context().clearCookies()
    await page.goto('/signin')
    await page.getByPlaceholder('Introduce tu email').click()

    await expectSignedInAs(page, email)
  })

  test('invites to create a passkey after an email sign-in', async ({
    page,
    request,
  }) => {
    const email = unique('invited')
    await addVirtualAuthenticator(page)

    await page.goto(
      await askForLink(page, request, email, { invitation: true }),
    )
    const invitation = page.getByRole('alertdialog')
    await invitation.getByRole('button', { name: 'Crear llave' }).click()

    await expect(page).toHaveURL('/books')
    await page.goto('/settings/profile')
    await expect(passkeys(page)).toHaveCount(1)
  })

  test('"Ahora no" keeps the invitation away at the next sign-in', async ({
    page,
    request,
  }) => {
    const email = unique('notnow')

    await page.goto(
      await askForLink(page, request, email, { invitation: true }),
    )
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Ahora no' })
      .click()
    await expect(page).toHaveURL('/books')

    await page.context().clearCookies()
    await page.goto(
      await askForLink(page, request, email, { invitation: true }),
    )

    await expect(page).toHaveURL('/books')
    await expect(page.getByRole('alertdialog')).toHaveCount(0)
  })

  test('signing in with a passkey does not invite to create one', async ({
    page,
    request,
  }) => {
    const email = unique('haskey')
    await page.goto(await askForLink(page, request, email))
    await page.goto('/settings/profile')
    await addVirtualAuthenticator(page)
    await addPasskey(page)
    await page.context().clearCookies()
    await page.goto('/signin')

    await page
      .getByRole('button', { name: 'Entrar con llave de acceso' })
      .click()

    await expectSignedInAs(page, email)
    await expect(page.getByRole('alertdialog')).toHaveCount(0)
  })

  test('a browser without passkeys is not invited', async ({
    page,
    request,
  }) => {
    await page.addInitScript(() => {
      Reflect.deleteProperty(window, 'PublicKeyCredential')
    })

    await page.goto(
      await askForLink(page, request, unique('nosupport'), {
        invitation: true,
      }),
    )

    await expect(page).toHaveURL('/books')
    await expect(page.getByRole('alertdialog')).toHaveCount(0)
  })

  test('a cancelled prompt says so and leaves the email link', async ({
    page,
  }) => {
    await page.goto('/signin')
    // An authenticator with no passkey, where nothing can be picked
    await addVirtualAuthenticator(page)

    await page
      .getByRole('button', { name: 'Entrar con llave de acceso' })
      .click()

    await expect(
      page.getByText(
        'No se ha podido entrar con la llave de acceso. Vuelve a intentarlo o usa el enlace por correo.',
      ),
    ).toBeVisible()
    await expect(page.getByPlaceholder('Introduce tu email')).toBeVisible()
  })

  test('an ADMIN_EMAILS account is neither invited nor offered passkeys', async ({
    page,
    request,
  }) => {
    // The address .env.test lists in ADMIN_EMAILS
    const email = 'rescue@uco.es'
    created.push(email)
    await addVirtualAuthenticator(page)

    await page.goto(
      await askForLink(page, request, email, { invitation: true }),
    )

    await expect(page).toHaveURL('/books')
    await expect(page.getByRole('alertdialog')).toHaveCount(0)
    await page.goto('/settings/profile')
    await expect(page.getByRole('region', { name: 'Ajustes' })).toBeVisible()
    await expect(
      page.getByRole('region', { name: 'Llaves de acceso' }),
    ).toHaveCount(0)
  })

  test('an admin promoted from the users panel is invited and adds passkeys', async ({
    page,
    request,
  }) => {
    const email = unique('promoted')
    await page.goto(
      await askForLink(page, request, email, { invitation: true }),
    )
    await expect(page.getByRole('alertdialog')).toBeVisible()
    await setRoles(email, ['ROLE_USER', 'ROLE_ADMIN'])
    await page.context().clearCookies()
    await addVirtualAuthenticator(page)

    await page.goto(
      await askForLink(page, request, email, { invitation: true }),
    )
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Crear llave' })
      .click()

    await expect(page).toHaveURL('/books')
    await page.goto('/settings/profile')
    await expect(passkeys(page)).toHaveCount(1)
  })

  test('a browser without passkeys shows no passkey controls', async ({
    page,
    request,
  }) => {
    await page.addInitScript(() => {
      Reflect.deleteProperty(window, 'PublicKeyCredential')
    })
    const email = unique('nopasskey')

    await page.goto('/signin')
    await expect(
      page.getByRole('button', { name: 'Continuar con el email' }),
    ).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'Entrar con llave de acceso' }),
    ).toHaveCount(0)

    await page.goto(await askForLink(page, request, email))
    await expect(page).toHaveURL('/books')
    await page.goto('/settings/profile')
    await expect(page.getByRole('region', { name: 'Ajustes' })).toBeVisible()
    await expect(
      page.getByRole('region', { name: 'Llaves de acceso' }),
    ).toHaveCount(0)
  })
})
