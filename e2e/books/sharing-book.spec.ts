import { readFile } from 'node:fs/promises'

import { type APIRequestContext, expect, test } from '../tests/fixtures'
import { prisma } from '../tests/helpers/prisma'

const WHATSAPP = 'WhatsApp/2.23.20.0'
const ORIGIN = process.env.BETTER_AUTH_URL as string

test.describe('Sharing a book link', () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test('the catalog shows the branded image in a large card', async ({
    request,
  }) => {
    const tags = await crawl(request, '/books')

    expect(tags['og:title']).toBe('Codex')
    expect(tags['og:site_name']).toBe('Codex')
    expect(tags['og:locale']).toBe('es_ES')
    expect(tags['twitter:card']).toBe('summary_large_image')
    expect(tags['og:image']).toBe(`${ORIGIN}/images/share.png`)
    const image = await expectImage(request, tags['og:image'])
    // A PNG's IHDR holds its width and height at bytes 16 and 20
    expect([image.readUInt32BE(16), image.readUInt32BE(20)]).toEqual([
      1200, 630,
    ])
  })

  test('a book with a cover shows its title, authors and cover', async ({
    bookPage,
    request,
  }) => {
    const id = await bookPage.addBook('Dune', [
      'Frank Herbert',
      'Brian Herbert',
    ])
    const { updatedAt } = await prisma.bookCover.create({
      data: {
        bookId: id,
        contentType: 'image/png',
        data: await readFile('public/icons/icon-512.png'),
      },
    })

    const tags = await crawl(request, `/books/${id}`)

    expect(tags['og:title']).toBe('Dune')
    expect(tags['og:description']).toContain('Frank Herbert')
    expect(tags['og:description']).toContain('Brian Herbert')
    expect(tags['og:site_name']).toBe('Codex')
    expect(tags['og:locale']).toBe('es_ES')
    expect(tags['twitter:card']).toBe('summary')
    expect(tags['og:image']).toBe(
      `${ORIGIN}/api/books/${id}/cover?v=${updatedAt.getTime()}`,
    )
    await expectImage(request, tags['og:image'])
  })

  test('a book without a cover shows the generic cover', async ({
    bookPage,
    request,
  }) => {
    const id = await bookPage.addBook('Sin portada', ['Jane Doe'])

    const tags = await crawl(request, `/books/${id}`)

    expect(tags['og:title']).toBe('Sin portada')
    expect(tags['og:image']).toBe(`${ORIGIN}/images/book.jpeg`)
    await expectImage(request, tags['og:image'])
  })

  test('a page behind sign-in shows only the site defaults', async ({
    request,
  }) => {
    const tags = await crawl(request, '/settings')

    expect(tags['og:title']).toBe('Codex')
    expect(tags['og:site_name']).toBe('Codex')
    expect(tags['og:locale']).toBe('es_ES')
  })
})

async function crawl(request: APIRequestContext, path: string) {
  const response = await request.get(path, {
    headers: { 'User-Agent': WHATSAPP },
  })
  expect(response.ok(), path).toBe(true)
  const [head = ''] = (await response.text()).split('</head>')

  const tags: Record<string, string> = {}
  for (const [, key = '', content = ''] of head.matchAll(
    /<meta (?:property|name)="([^"]+)" content="([^"]*)"/g,
  )) {
    tags[key] = content.replaceAll('&amp;', '&')
  }
  return tags
}

async function expectImage(request: APIRequestContext, url = '') {
  const response = await request.get(url)
  expect(response.status(), url).toBe(200)
  expect(response.headers()['content-type'], url).toMatch(/^image\//)
  return response.body()
}
