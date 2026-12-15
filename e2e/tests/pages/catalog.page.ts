import { expect, type Page } from '@playwright/test'

export class CatalogPage {
  constructor(private readonly page: Page) {}

  book(title: string) {
    return this.page.getByRole('article', { name: title })
  }

  async goto(query = '') {
    await this.page.goto(query ? `/books?${query}` : '/books')
  }

  async loan(title: string) {
    await this.book(title)
      .getByRole('button', { name: 'Pedir prestado' })
      .click()
    await this.page
      .getByText('Libro marcado como prestado.')
      .waitFor({ state: 'visible' })
  }

  async return(title: string) {
    await this.book(title).getByRole('button', { name: 'Devolver' }).click()
    await this.page
      .getByText('Libro marcado como devuelto.')
      .waitFor({ state: 'visible' })
  }

  async expectStatus(title: string, status: string) {
    await expect(
      this.book(title).getByText(status, { exact: true }),
    ).toBeVisible()
  }
}
