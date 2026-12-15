import { expect, type Page } from '@playwright/test'
import { ulid } from 'ulid'

import { prisma } from '../helpers/prisma'

export class BookPage {
  constructor(private readonly page: Page) {}

  /** The form in the panel that registers or edits a book. */
  get form() {
    return this.page.getByRole('form', { name: /^(Añadir|Editar) libro$/ })
  }

  async goto(id?: string) {
    await this.page.goto(`/admin/books?panel=${id ?? 'new'}`)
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

  async withdraw(id: string) {
    await prisma.book.update({
      data: {
        state: 'WITHDRAWN',
        withdrawnAt: new Date(),
        withdrawnReason: 'LOST',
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
    await this.form.getByLabel('Portada').setInputFiles(path)
  }

  async editAuthors(authors: string[]) {
    await this.form.getByLabel('Autores').fill(authors.join(', '))
  }

  async editTitle(title: string) {
    await this.form.getByLabel('Título').fill(title)
  }

  async editIsbn(isbn: string) {
    await this.form.getByLabel('ISBN').fill(isbn)
  }

  async submit() {
    await this.form.getByRole('button', { name: 'Guardar' }).click()
  }

  async lookupIsbn(isbn: string) {
    await this.editIsbn(isbn)
    await this.form.getByRole('button', { name: 'Buscar datos' }).click()
  }

  async stored(id: string) {
    return prisma.book.findUniqueOrThrow({
      include: { cover: { select: { bookId: true } } },
      where: { id },
    })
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
