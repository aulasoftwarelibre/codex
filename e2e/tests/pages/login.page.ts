import type { Page } from '@playwright/test'

import { skipPasskeyInvitation } from '../helpers/sign-in'

export class LoginPage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto('/signin')
  }

  async login(email: string) {
    await skipPasskeyInvitation(this.page.context())
    // Insert email
    await this.page.getByPlaceholder('Introduce tu email').fill(email)
    await this.page
      .getByRole('button', { name: 'Continuar con el email' })
      .click()

    await this.page
      .getByRole('heading', { name: 'Verifica tu correo' })
      .waitFor()

    // Open WebMail
    const webMailPage = await this.page.context().newPage()
    await webMailPage.goto('http://localhost:8025/monitor')
    await webMailPage
      .getByRole('cell', { name: '<aulasoftwarelibre@uco.es>' })
      .first()
      .click()

    // Open login link
    await webMailPage.getByRole('link', { name: 'VERIFICAR' }).click()

    return webMailPage
  }
}
