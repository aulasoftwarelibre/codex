import { readFile } from 'node:fs/promises'

import { USER_AUTH_FILE } from '../tests/constants'
import { type APIRequestContext, expect, test } from '../tests/fixtures'
import { prisma } from '../tests/helpers/prisma'

const WHATSAPP = 'WhatsApp/2.23.20.0'
const ORIGIN = process.env.BETTER_AUTH_URL as string

const ANONYMOUS = { cookies: [], origins: [] }

test.describe('Sharing the catalog link', () => {
  test.use({ storageState: ANONYMOUS })

  test('The catalog shows the branded image in a large card', async ({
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
})

test.describe('Sharing a book link', () => {
  test.use({ storageState: ANONYMOUS })

  let id: string

  test.afterEach('Delete fixtures', async ({ bookPage }) => {
    await bookPage.remove(id)
  })

  test('A book with a cover shows its title, authors and cover', async ({
    bookPage,
    request,
  }) => {
    id = await bookPage.addBook('Dune', ['Frank Herbert', 'Brian Herbert'])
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

  test('A book without a cover shows the generic cover', async ({
    bookPage,
    request,
  }) => {
    id = await bookPage.addBook('Sin portada', ['Jane Doe'])

    const tags = await crawl(request, `/books/${id}`)

    expect(tags['og:title']).toBe('Sin portada')
    expect(tags['og:image']).toBe(`${ORIGIN}/images/book.jpeg`)
    await expectImage(request, tags['og:image'])
  })
})

test.describe('Sharing a link behind sign-in', () => {
  test.use({ storageState: USER_AUTH_FILE })

  test('A signed-in page shows only the site defaults', async ({ page }) => {
    const tags = await crawl(page.request, '/settings/profile')

    expect(tags['og:title']).toBe('Codex')
    expect(tags['og:image']).toBe(`${ORIGIN}/images/share.png`)
    expect(tags['twitter:card']).toBe('summary_large_image')
  })
})

async function crawl(request: APIRequestContext, path: string) {
  const response = await request.get(path, {
    headers: { 'User-Agent': WHATSAPP },
    maxRedirects: 0,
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
