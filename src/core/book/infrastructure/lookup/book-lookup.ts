import { createHash } from 'node:crypto'

import { Cover } from '@/core/book/domain/model/cover'
import type { BookData } from '@/core/book/infrastructure/lookup/book-data'
import {
  amazon,
  type Get,
  googleBooks,
  type LookupSource,
  openLibrary,
} from '@/core/book/infrastructure/lookup/sources'
import type { Isbn } from '@/core/common/domain/value-objects/isbn'

const COVER_HOSTS = [
  'openlibrary.org',
  'archive.org',
  'google.com',
  'googleusercontent.com',
  'media-amazon.com',
  'ssl-images-amazon.com',
]

// Amazon answers a missing cover with a 43-byte GIF
const MIN_COVER_BYTES = 1024

// Google Books answers a missing cover with an "image not available" PNG
const GOOGLE_NO_COVER_SHA256 =
  'e3f8c414b288cbdf4e6d1e00eb6d3826157d10a5b5628b9318f726ea490eca12'

interface BookLookupOptions {
  /** Open Library covers redirect to archive.org, which can take seconds. */
  coverTimeoutMs?: number
  fetch?: typeof globalThis.fetch
  googleBooksKey?: string
  timeoutMs?: number
}

export class BookLookup {
  private readonly get: Get
  private readonly getCover: Get
  private readonly sources: LookupSource[]

  constructor({
    coverTimeoutMs = 15000,
    fetch = globalThis.fetch,
    googleBooksKey,
    timeoutMs = 5000,
  }: BookLookupOptions = {}) {
    this.get = (url, headers) =>
      fetch(url, { headers, signal: AbortSignal.timeout(timeoutMs) })
    this.getCover = (url) =>
      fetch(url, { signal: AbortSignal.timeout(coverTimeoutMs) })
    this.sources = [
      openLibrary(this.get),
      ...(googleBooksKey ? [googleBooks(this.get, googleBooksKey)] : []),
      amazon(this.get),
    ]
  }

  async find(isbn: Isbn): Promise<BookData> {
    const book: BookData = {}

    for (const source of this.sources) {
      let found: BookData
      try {
        found = await source.find(isbn)
      } catch {
        continue
      }

      if (!book.title && found.title) book.title = found.title
      if (!book.authors?.length && found.authors?.length) {
        book.authors = found.authors
      }
      if (
        !book.coverUrl &&
        found.coverUrl &&
        (await this.fetchCover(found.coverUrl))
      ) {
        book.coverUrl = found.coverUrl
      }

      if (book.title && book.authors && book.coverUrl) break
    }

    return book
  }

  async fetchCover(url: string): Promise<Uint8Array | undefined> {
    if (!isCoverUrl(url)) return undefined

    try {
      const response = await this.getCover(url)
      if (!response.ok) return undefined

      const data = new Uint8Array(await response.arrayBuffer())
      if (isPlaceholder(data)) return undefined

      Cover.create(data)

      return data
    } catch {
      return undefined
    }
  }
}

function isPlaceholder(data: Uint8Array): boolean {
  return (
    data.byteLength < MIN_COVER_BYTES ||
    createHash('sha256').update(data).digest('hex') === GOOGLE_NO_COVER_SHA256
  )
}

function isCoverUrl(url: string): boolean {
  try {
    const { hostname, protocol } = new URL(url)

    return (
      protocol === 'https:' &&
      COVER_HOSTS.some(
        (host) => hostname === host || hostname.endsWith(`.${host}`),
      )
    )
  } catch {
    return false
  }
}
