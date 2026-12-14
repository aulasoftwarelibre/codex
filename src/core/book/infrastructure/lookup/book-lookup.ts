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

interface BookLookupOptions {
  fetch?: typeof globalThis.fetch
  googleBooksKey?: string
  timeoutMs?: number
}

export class BookLookup {
  private readonly get: Get
  private readonly sources: LookupSource[]

  constructor({
    fetch = globalThis.fetch,
    googleBooksKey,
    timeoutMs = 5000,
  }: BookLookupOptions = {}) {
    this.get = (url, headers) =>
      fetch(url, { headers, signal: AbortSignal.timeout(timeoutMs) })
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
      const response = await this.get(url)
      if (!response.ok) return undefined

      const data = new Uint8Array(await response.arrayBuffer())
      if (data.byteLength < MIN_COVER_BYTES) return undefined

      Cover.create(data)

      return data
    } catch {
      return undefined
    }
  }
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
