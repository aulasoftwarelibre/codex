import { expect, type Page } from '@playwright/test'
import { ulid } from 'ulid'

import { prisma } from '../helpers/prisma'

export class BookPage {
  constructor(private readonly page: Page) {}

  // The header has a search box with similar words
  private get main() {
    return this.page.getByRole('main')
  }

  async goto(id?: string) {
    if (!id) {
      await this.page.goto('/books/new')
      return
    }

    await this.page.goto(`/books/${id}/edit`)
  }

  async open(id: string) {
    await this.page.goto(`/books/${id}`)
  }

  async lend(id: string, email: string) {
    await prisma.book.update({
      data: {
        loan: { create: { user: { connect: { email } } } },
        state: 'LOANED',
      },
      where: { id },
    })
  }

  async addBook(title: string, authors: string[], isbn?: string) {
    const { id } = await prisma.book.create({
      data: {
        authors,
        id: ulid(),
        isbn,
        title,
      },
    })

    return id
  }

  async fillForm(title: string, authors: string[], cover?: string) {
    await this.editTitle(title)
    await this.editAuthors(authors)
    if (cover) await this.editCover(cover)
  }

  async editCover(path: string) {
    await this.page.getByLabel('Portada').setInputFiles(path)
  }

  async editAuthors(authors: string[]) {
    await this.main.getByPlaceholder('Autores').fill(authors.join(', '))
  }

  async editTitle(title: string) {
    await this.main.getByPlaceholder('Título').fill(title)
  }

  async submit() {
    await this.page.getByRole('button', { name: 'Enviar' }).last().click()
  }

  async lookupIsbn(isbn: string) {
    await this.main.getByPlaceholder('ISBN').first().fill(isbn)
    await this.page.getByRole('button', { name: 'Enviar' }).first().click()
  }

  async expectStoredCover(title: string, id: string) {
    await expect(
      this.page
        .getByRole('main')
        .getByRole('img', { name: title })
        .locator('img'),
    ).toHaveAttribute(
      'src',
      new RegExp(encodeURIComponent(`/api/books/${id}/cover`)),
    )
  }

  async remove(id: string) {
    await prisma.book.deleteMany({ where: { id } })
  }

  async removeAll(ids?: string[]) {
    if (!ids) {
      await prisma.book.deleteMany({})
      return
    }

    await prisma.book.deleteMany({ where: { id: { in: ids } } })
  }
}
