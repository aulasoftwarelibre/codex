import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it, vi } from 'vitest'

import { BookLookup } from '@/core/book/infrastructure/lookup/book-lookup'
import { Isbn } from '@/core/common/domain/value-objects/isbn'

const fixture = (name: string) =>
  readFileSync(join(import.meta.dirname, 'fixtures', name), 'utf8')

const jpeg = (size = 4000) => {
  const bytes = new Uint8Array(size)
  bytes.set([0xff, 0xd8, 0xff])
  return bytes
}
const placeholderGif = new Uint8Array([
  0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 1, 0, 1, 0, 0x80, 0, 0, 0xff, 0xff, 0xff,
  0, 0, 0, 0x21, 0xf9, 4, 1, 0, 0, 0, 0, 0x2c, 0, 0, 0, 0, 1, 0, 1, 0, 0, 2, 2,
  0x44, 1, 0, 0x3b,
])

const googleNoCover = new Uint8Array(
  readFileSync(join(import.meta.dirname, 'fixtures/google-books-no-cover.png')),
)

const ISBN = Isbn.create('9780140328721')
const ISBN_979 = Isbn.create('9791032300039')

const OPEN_LIBRARY_COVER = 'https://covers.openlibrary.org/b/id/8739161-L.jpg'
const GOOGLE_COVER =
  'https://books.google.com/books/content?id=abc123&printsec=frontcover&img=1&zoom=1'
const AMAZON_COVER = 'https://m.media-amazon.com/images/I/41abc._SL1000_.jpg'

type Reply = Response | Error | 'hang'
const text = (body: string, status = 200) => new Response(body, { status })
const image = (bytes: Uint8Array) =>
  new Response(bytes as BodyInit, { headers: { 'content-type': 'image/jpeg' } })

function network(routes: Record<string, Reply>) {
  return vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input)
    const key = Object.keys(routes).find((route) => url.includes(route))
    if (!key) throw new Error(`Unexpected request: ${url}`)
    const reply = routes[key]
    if (reply instanceof Error) throw reply
    if (reply === 'hang') {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () =>
          reject(init.signal?.reason),
        )
      })
    }
    return (reply as Response).clone()
  })
}

const requested = (fetch: ReturnType<typeof network>, part: string) =>
  fetch.mock.calls.some(([url]) => String(url).includes(part))

const OPEN_LIBRARY = 'openlibrary.org/api/books'
const GOOGLE = 'googleapis.com/books'
const AMAZON = 'amazon.es/dp/'

const lookup = (fetch: ReturnType<typeof network>, googleBooksKey?: string) =>
  new BookLookup({
    fetch: fetch as unknown as typeof globalThis.fetch,
    googleBooksKey,
    timeoutMs: 50,
  })

describe('BookLookup', () => {
  it('should take everything from Open Library and stop there', async () => {
    const fetch = network({
      [OPEN_LIBRARY]: text(fixture('open-library-found.json')),
      'covers.openlibrary.org': image(jpeg()),
    })

    const book = await lookup(fetch, 'key').find(ISBN)

    expect(book).toEqual({
      authors: ['Roald Dahl'],
      coverUrl: OPEN_LIBRARY_COVER,
      title: 'Fantastic Mr. Fox',
    })
    expect(requested(fetch, GOOGLE)).toBe(false)
    expect(requested(fetch, AMAZON)).toBe(false)
  })

  it('should fill only the missing cover from the next source', async () => {
    const fetch = network({
      [OPEN_LIBRARY]: text(fixture('open-library-no-cover.json')),
      [GOOGLE]: text(fixture('google-books-found.json')),
      'books.google.com': image(jpeg()),
    })

    const book = await lookup(fetch, 'key').find(ISBN)

    expect(book).toEqual({
      authors: ['Roald Dahl'],
      coverUrl: GOOGLE_COVER,
      title: 'Fantastic Mr. Fox',
    })
    expect(requested(fetch, AMAZON)).toBe(false)
  })

  it('should send the Google Books key', async () => {
    const fetch = network({
      [OPEN_LIBRARY]: text(fixture('open-library-empty.json')),
      [GOOGLE]: text(fixture('google-books-empty.json')),
      [AMAZON]: text(fixture('amazon-robot-check.html')),
    })

    await lookup(fetch, 'secret').find(ISBN)

    expect(
      fetch.mock.calls.some(
        ([url]) =>
          String(url).includes(GOOGLE) &&
          String(url).includes('isbn:9780140328721') &&
          String(url).includes('key=secret'),
      ),
    ).toBe(true)
  })

  it('should skip Google Books without a key', async () => {
    const fetch = network({
      [OPEN_LIBRARY]: text(fixture('open-library-empty.json')),
      [AMAZON]: text(fixture('amazon-product.html')),
      'media-amazon.com': image(jpeg()),
    })

    const book = await lookup(fetch).find(ISBN)

    expect(requested(fetch, GOOGLE)).toBe(false)
    expect(book.title).toBe('Fantastic Mr Fox & Co')
  })

  it('should read Amazon.es with the ISBN-10 and only its authors', async () => {
    const fetch = network({
      [OPEN_LIBRARY]: text(fixture('open-library-empty.json')),
      [AMAZON]: text(fixture('amazon-product.html')),
      'media-amazon.com': image(jpeg()),
    })

    const book = await lookup(fetch).find(ISBN)

    expect(requested(fetch, 'amazon.es/dp/0140328726')).toBe(true)
    expect(book).toEqual({
      authors: ['Roald Dahl'],
      coverUrl: AMAZON_COVER,
      title: 'Fantastic Mr Fox & Co',
    })
  })

  it('should skip Amazon for 979 ISBNs', async () => {
    const fetch = network({
      [OPEN_LIBRARY]: text(fixture('open-library-empty.json')),
    })

    const book = await lookup(fetch).find(ISBN_979)

    expect(requested(fetch, AMAZON)).toBe(false)
    expect(book).toEqual({})
  })

  it('should carry on when a source answers with an error', async () => {
    const fetch = network({
      [OPEN_LIBRARY]: text(fixture('open-library-empty.json')),
      [GOOGLE]: text(fixture('google-books-quota.json'), 429),
      [AMAZON]: text(fixture('amazon-product.html')),
      'media-amazon.com': image(jpeg()),
    })

    const book = await lookup(fetch, 'key').find(ISBN)

    expect(book.title).toBe('Fantastic Mr Fox & Co')
  })

  it('should carry on when a source fails', async () => {
    const fetch = network({
      [OPEN_LIBRARY]: new Error('network down'),
      [GOOGLE]: text(fixture('google-books-found.json')),
      'books.google.com': image(jpeg()),
    })

    const book = await lookup(fetch, 'key').find(ISBN)

    expect(book.title).toBe('Fantastic Mr Fox')
  })

  it('should carry on when a source times out', async () => {
    const fetch = network({
      [OPEN_LIBRARY]: 'hang',
      [GOOGLE]: text(fixture('google-books-found.json')),
      'books.google.com': image(jpeg()),
    })

    const book = await lookup(fetch, 'key').find(ISBN)

    expect(book.title).toBe('Fantastic Mr Fox')
  })

  it('should not count a placeholder image as a cover', async () => {
    const fetch = network({
      [OPEN_LIBRARY]: text(fixture('open-library-empty.json')),
      [AMAZON]: text(fixture('amazon-product.html')),
      'media-amazon.com': image(placeholderGif),
    })

    const book = await lookup(fetch).find(ISBN)

    expect(book).toEqual({
      authors: ['Roald Dahl'],
      title: 'Fantastic Mr Fox & Co',
    })
  })

  it('should keep looking when a source only has a placeholder cover', async () => {
    const fetch = network({
      [OPEN_LIBRARY]: text(fixture('open-library-found.json')),
      'covers.openlibrary.org': image(placeholderGif),
      [GOOGLE]: text(fixture('google-books-found.json')),
      'books.google.com': image(jpeg()),
    })

    const book = await lookup(fetch, 'key').find(ISBN)

    expect(book.coverUrl).toBe(GOOGLE_COVER)
  })

  it('should keep looking when Google Books answers "image not available"', async () => {
    const fetch = network({
      [OPEN_LIBRARY]: text(fixture('open-library-no-cover.json')),
      [GOOGLE]: text(fixture('google-books-found.json')),
      'books.google.com': image(googleNoCover),
      [AMAZON]: text(fixture('amazon-product.html')),
      'media-amazon.com': image(jpeg()),
    })

    const book = await lookup(fetch, 'key').find(ISBN)

    expect(book.coverUrl).toBe(AMAZON_COVER)
  })

  it('should find nothing when no source knows the book', async () => {
    const fetch = network({
      [OPEN_LIBRARY]: text(fixture('open-library-empty.json')),
      [GOOGLE]: text(fixture('google-books-empty.json')),
      [AMAZON]: text(fixture('amazon-robot-check.html')),
    })

    expect(await lookup(fetch, 'key').find(ISBN)).toEqual({})
  })

  describe('fetchCover', () => {
    it('should download the cover of a known source', async () => {
      const fetch = network({ 'covers.openlibrary.org': image(jpeg()) })

      const data = await lookup(fetch).fetchCover(OPEN_LIBRARY_COVER)

      expect(data?.byteLength).toBe(4000)
    })

    it('should wait longer for a cover than for book data', async () => {
      const fetch = vi.fn(
        (_url: string, init?: RequestInit) =>
          new Promise<Response>((resolve, reject) => {
            setTimeout(() => resolve(image(jpeg())), 100)
            init?.signal?.addEventListener('abort', () =>
              reject(init.signal?.reason),
            )
          }),
      )

      const data = await lookup(fetch as ReturnType<typeof network>).fetchCover(
        OPEN_LIBRARY_COVER,
      )

      expect(data?.byteLength).toBe(4000)
    })

    it('should refuse other hosts without requesting them', async () => {
      const fetch = network({})

      const data = await lookup(fetch).fetchCover('https://evil.example/a.jpg')

      expect(data).toBeUndefined()
      expect(fetch).not.toHaveBeenCalled()
    })

    it('should ignore placeholders and failures', async () => {
      expect(
        await lookup(
          network({ 'media-amazon.com': image(placeholderGif) }),
        ).fetchCover(AMAZON_COVER),
      ).toBeUndefined()
      expect(
        await lookup(
          network({ 'media-amazon.com': new Error('down') }),
        ).fetchCover(AMAZON_COVER),
      ).toBeUndefined()
    })
  })
})
