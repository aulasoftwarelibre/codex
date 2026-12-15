// Codex does not work offline: this only shows a page that says so.
// It stores that page and what it needs to look right, never other pages or data.
const CACHE = 'codex-offline'
const OFFLINE = '/offline'

async function storeOfflinePage() {
  // Without cookies: the page must not carry anyone's name
  const response = await fetch(OFFLINE, {
    cache: 'no-store',
    credentials: 'omit',
  })
  if (!response.ok) return

  const html = await response.clone().text()
  const assets = [
    ...new Set(
      [...html.matchAll(/(?:href|src)="(\/_next\/static\/[^"]+\.(?:css|woff2))"/g)].map(
        (match) => match[1],
      ),
    ),
  ]

  // A new version replaces everything the old one stored
  await caches.delete(CACHE)
  const cache = await caches.open(CACHE)
  await cache.put(OFFLINE, response)
  await cache.addAll(assets)
}

self.addEventListener('install', (event) => {
  event.waitUntil(storeOfflinePage().then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('message', (event) => {
  if (event.data === 'refresh-offline') event.waitUntil(storeOfflinePage())
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => (await caches.match(OFFLINE)) ?? Response.error()),
    )
  } else if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      fetch(request).catch(async () => (await caches.match(request)) ?? Response.error()),
    )
  }
})
