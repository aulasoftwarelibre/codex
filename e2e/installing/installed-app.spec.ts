import { expect, type Page, test } from '../tests/fixtures'
import { LoginPage } from '../tests/pages/login.page'

test.describe('The installed app', () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test('Chrome considers it installable, with its icons and shortcut', async ({
    page,
    request,
  }) => {
    await page.goto('/books')
    const cdp = await page.context().newCDPSession(page)

    await expect
      .poll(
        async () =>
          (await cdp.send('Page.getInstallabilityErrors')).installabilityErrors,
      )
      .toEqual([])

    const manifest = await (await request.get('/manifest.webmanifest')).json()
    expect(manifest).toMatchObject({
      display: 'standalone',
      name: 'Codex',
      shortcuts: [expect.objectContaining({ name: 'Escanear', url: '/scan' })],
    })
    const icons: { sizes: string; src: string; type: string }[] = [
      ...manifest.icons,
      ...manifest.shortcuts.flatMap(
        (shortcut: { icons: unknown[] }) => shortcut.icons,
      ),
    ]
    expect(
      manifest.icons.some(
        (icon: { purpose?: string }) => icon.purpose === 'maskable',
      ),
    ).toBe(true)
    for (const icon of icons) {
      const response = await request.get(icon.src)
      expect(response.status(), icon.src).toBe(200)
      expect(response.headers()['content-type'], icon.src).toBe(icon.type)
      expect(pngSize(await response.body()), icon.src).toBe(icon.sizes)
    }
  })

  test('the tab and those who probe the usual paths get the icon', async ({
    page,
    request,
  }) => {
    await page.goto('/books')

    const head = page.locator('head')
    await expect(
      head.locator('link[rel="icon"][type="image/svg+xml"]'),
    ).toHaveCount(1)
    const pngLink = head.locator('link[rel="icon"][type="image/png"]')
    await expect(pngLink).toHaveCount(1)
    const png = await pngLink.getAttribute('href')
    expect(png).not.toBeNull()
    await expect(head.locator('link[rel="apple-touch-icon"]')).toHaveCount(1)

    for (const path of [
      png as string,
      '/favicon.ico',
      '/apple-touch-icon.png',
    ]) {
      const response = await request.get(path)
      expect(response.status(), path).toBe(200)
      expect(response.headers()['content-type'], path).toMatch(/^image\//)
    }
  })

  test('an iPhone gets its name, icon and full screen', async ({
    page,
    request,
  }) => {
    await page.goto('/books')

    await expect(
      page.locator('meta[name="apple-mobile-web-app-title"]'),
    ).toHaveAttribute('content', 'Codex')
    await expect(
      page
        .locator(
          'meta[name="mobile-web-app-capable"], meta[name="apple-mobile-web-app-capable"]',
        )
        .first(),
    ).toHaveAttribute('content', 'yes')
    await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
      'content',
      /viewport-fit=cover/,
    )
    const icon = await page
      .locator('link[rel="apple-touch-icon"]')
      .getAttribute('href')
    expect((await request.get(icon ?? '')).ok()).toBe(true)
  })

  test('the phone bars follow the theme chosen', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/books')

    await page
      .getByRole('button', { name: 'Cambiar entre tema claro y oscuro' })
      .click()

    for (const meta of await page.locator('meta[name="theme-color"]').all()) {
      await expect(meta).toHaveAttribute('content', '#272b29')
    }
  })

  test('says so without a connection, and lets the person retry', async ({
    context,
    page,
  }) => {
    await page.goto('/books')
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready
    })
    await expect
      .poll(() => page.evaluate(async () => !!(await caches.match('/offline'))))
      .toBe(true)

    await context.setOffline(true)
    await page.goto('/books?q=tolkien')

    await expect(
      page.getByRole('heading', { name: 'Sin conexión' }),
    ).toBeVisible()
    await expect(page).toHaveURL('/books?q=tolkien')

    await context.setOffline(false)
    await page.getByRole('link', { name: 'Reintentar' }).click()

    await expect(
      page.getByRole('heading', { name: 'Sin conexión' }),
    ).toHaveCount(0)
    await expect(page).toHaveURL('/books?q=tolkien')
  })

  test('stores no pages or data on the phone', async ({ page }) => {
    await page.goto('/books')
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready
    })
    await page.goto('/scan')
    await page.goto('/books?q=tolkien')

    const stored = await page.evaluate(async () => {
      const urls: string[] = []
      for (const name of await caches.keys()) {
        const cache = await caches.open(name)
        for (const request of await cache.keys()) {
          urls.push(new URL(request.url).pathname)
        }
      }
      return urls
    })

    expect(stored).toContain('/offline')
    expect(
      stored.filter(
        (path) => path !== '/offline' && !path.startsWith('/_next/static/'),
      ),
    ).toEqual([])
  })

  test('signing out leaves only the theme and the camera on the phone', async ({
    page,
  }) => {
    const loginPage = new LoginPage(page)
    await loginPage.goto()
    const signedIn = await loginPage.login(`forget${Date.now()}@uco.es`)
    await signedIn.evaluate(() => {
      localStorage.setItem('theme', 'dark')
      localStorage.setItem('codex-camera', '{"deviceId":"back"}')
      localStorage.setItem('draft', 'Mi reseña')
      sessionStorage.setItem('search', 'tolkien')
    })

    await signedIn.getByRole('button', { name: 'Menú de usuario' }).click()
    await signedIn.getByRole('menuitem', { name: 'Cerrar sesión' }).click()
    await expect(
      signedIn
        .getByRole('banner')
        .getByRole('link', { name: 'Iniciar sesión' }),
    ).toBeVisible()

    expect(await storedKeys(signedIn)).toEqual({
      local: ['codex-camera', 'theme'],
      session: [],
    })
    const cookies = await signedIn.context().cookies()
    expect(cookies.filter((cookie) => cookie.name.includes('session'))).toEqual(
      [],
    )
  })
})

async function storedKeys(page: Page) {
  return page.evaluate(() => ({
    local: Object.keys(localStorage).sort(),
    session: Object.keys(sessionStorage),
  }))
}

function pngSize(png: Buffer) {
  return `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`
}
