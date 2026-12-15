import { USER_AUTH_FILE } from '../tests/constants'
import { expect, type Page, test } from '../tests/fixtures'

// The browser's simulated camera, which the headless shell lacks
test.use({
  channel: 'chromium',
  launchOptions: { args: ['--use-fake-device-for-media-stream'] },
  storageState: USER_AUTH_FILE,
})

async function countCameraRequests(page: Page) {
  await page.addInitScript(() => {
    const devices = navigator.mediaDevices
    const ask = devices.getUserMedia.bind(devices)
    sessionStorage.setItem('camera-requests', '0')
    devices.getUserMedia = (constraints) => {
      const count = Number(sessionStorage.getItem('camera-requests')) + 1
      sessionStorage.setItem('camera-requests', String(count))
      return ask(constraints)
    }
  })

  return () =>
    page.evaluate(() => Number(sessionStorage.getItem('camera-requests')))
}

async function search(page: Page, isbn: string) {
  await page.getByLabel('¿No lo lee? Escribe el ISBN').fill(isbn)
  await page.getByRole('button', { name: 'Buscar' }).click()
}

test.describe('The camera', () => {
  test.describe('allowed', () => {
    test.use({ permissions: ['camera'] })

    test('is asked for once per visit to the scan screen', async ({ page }) => {
      const requests = await countCameraRequests(page)
      await page.goto('/books')
      expect(await requests()).toBe(0)

      await page.goto('/scan')
      await expect(page.getByText('Cámara activa')).toBeVisible()
      await search(page, '978013235')
      await expect(
        page.getByText('El ISBN no es válido.', { exact: false }),
      ).toBeVisible()
      await search(page, '978013235')

      expect(await requests()).toBe(1)
    })
  })

  test.describe('never asked for', () => {
    test.use({ permissions: ['camera'] })

    test('explains why before the browser asks', async ({ page }) => {
      // Playwright answers for the browser: this is the state before its question
      await page.addInitScript(() => {
        navigator.permissions.query = async () =>
          ({ state: 'prompt' }) as PermissionStatus
      })
      await page.goto('/scan')
      await expect(
        page.getByText(/para leer el código de barras/),
      ).toBeVisible()
      await expect(page.getByText('Cámara activa')).toHaveCount(0)

      await page.getByRole('button', { name: 'Activar la cámara' }).click()

      await expect(page.getByText('Cámara activa')).toBeVisible()
    })
  })

  test.describe('denied', () => {
    test('says how to allow it again, and typing the ISBN still works', async ({
      page,
    }) => {
      await page.goto('/scan')

      // Playwright refuses what the test does not grant
      await page.getByRole('button', { name: 'Activar la cámara' }).click()

      await expect(
        page.getByRole('region', { name: 'Cámara' }).getByRole('alert'),
      ).toContainText('Has bloqueado la cámara')
      await search(page, '978013235')
      await expect(
        page.getByText('El ISBN no es válido.', { exact: false }),
      ).toBeVisible()
    })
  })
})
