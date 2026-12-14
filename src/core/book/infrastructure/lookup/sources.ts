import type { BookData } from '@/core/book/infrastructure/lookup/book-data'
import type { Isbn } from '@/core/common/domain/value-objects/isbn'

export type Get = (url: string, headers?: HeadersInit) => Promise<Response>

export interface LookupSource {
  find(isbn: Isbn): Promise<BookData>
}

async function json(get: Get, url: string): Promise<unknown> {
  const response = await get(url)

  if (!response.ok) throw new Error(`${response.status} from ${url}`)

  return response.json()
}

interface OpenLibraryBook {
  authors?: { name?: string }[]
  cover?: { large?: string; medium?: string }
  title?: string
}

export const openLibrary = (get: Get): LookupSource => ({
  async find(isbn) {
    const key = `ISBN:${isbn.value}`
    const body = (await json(
      get,
      `https://openlibrary.org/api/books?bibkeys=${key}&format=json&jscmd=data`,
    )) as Record<string, OpenLibraryBook | undefined>
    const book = body[key]

    return {
      authors: book?.authors?.flatMap(({ name }) => (name ? [name] : [])),
      coverUrl: book?.cover?.large ?? book?.cover?.medium,
      title: book?.title,
    }
  },
})

interface GoogleBooksVolumes {
  items?: {
    volumeInfo?: {
      authors?: string[]
      imageLinks?: { thumbnail?: string }
      title?: string
    }
  }[]
}

export const googleBooks = (get: Get, apiKey: string): LookupSource => ({
  async find(isbn) {
    const body = (await json(
      get,
      `https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn.value}&key=${encodeURIComponent(apiKey)}`,
    )) as GoogleBooksVolumes
    const info = body.items?.[0]?.volumeInfo
    const thumbnail = info?.imageLinks?.thumbnail

    return {
      authors: info?.authors,
      coverUrl: thumbnail
        ?.replace(/^http:/, 'https:')
        .replace('&edge=curl', ''),
      title: info?.title,
    }
  },
})

const ENTITIES: Record<string, string> = {
  '&#39;': "'",
  '&amp;': '&',
  '&gt;': '>',
  '&lt;': '<',
  '&quot;': '"',
}

const decode = (text: string) =>
  text.replaceAll(
    /&#39;|&amp;|&gt;|&lt;|&quot;/g,
    (entity) => ENTITIES[entity]!,
  )

const AUTHOR =
  /<span class="author[^"]*"[^>]*>\s*<a[^>]*>([^<]+)<\/a>(?:<span class="contribution"[^>]*>\s*<span[^>]*>\s*\(([^)]*)\))?/g

export const amazon = (get: Get): LookupSource => ({
  async find(isbn) {
    const isbn10 = isbn.toIsbn10()

    if (!isbn10) return {}

    const response = await get(`https://www.amazon.es/dp/${isbn10}`, {
      'accept-language': 'es-ES,es;q=0.9',
      'user-agent':
        'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
    })

    if (!response.ok) throw new Error(`${response.status} from Amazon`)

    const html = await response.text()
    const title = /<span id="productTitle"[^>]*>([\s\S]*?)<\/span>/.exec(html)
    const image = /<img[^>]*id="landingImage"[^>]*>/.exec(html)?.[0]
    const authors = [...html.matchAll(AUTHOR)]
      .filter(([, , role]) => !role || /autor/i.test(role))
      .map(([, name]) => decode(name!.trim()))

    return {
      authors,
      coverUrl:
        /data-old-hires="(https:[^"]+)"/.exec(image ?? '')?.[1] ??
        /\ssrc="(https:[^"]+)"/.exec(image ?? '')?.[1],
      title: title ? decode(title[1]!.trim()) : undefined,
    }
  },
})
