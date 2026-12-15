import { USER_AUTH_FILE } from '../tests/constants'
import { expect, test } from '../tests/fixtures'

test.use({ storageState: USER_AUTH_FILE })

const LOANED = 'Libro marcado como prestado.'
const RETURNED = 'Libro marcado como devuelto.'
const CLOSES_IN = 6000

test.describe('Notices on a touch phone', () => {
  test.beforeEach('Create fixtures', async ({ bookPage, catalogPage }) => {
    await bookPage.addBook('A example book', ['Jenny Doe'])
    await catalogPage.goto()
  })

  test('closes by itself when untouched', async ({ catalogPage, page }) => {
    await catalogPage.loan('A example book')

    await expect(page.getByText(LOANED)).toBeHidden({ timeout: CLOSES_IN })
  })

  test('closes by itself after being tapped', async ({ catalogPage, page }) => {
    await catalogPage.loan('A example book')

    await page.getByText(LOANED).tap()

    await expect(page.getByText(LOANED)).toBeHidden({ timeout: CLOSES_IN })
  })

  test('closes by itself after a previous one was closed by hand', async ({
    catalogPage,
    page,
  }) => {
    await catalogPage.loan('A example book')
    await page.getByRole('button', { name: 'Cerrar' }).tap()
    await expect(page.getByText(LOANED)).toBeHidden()

    await catalogPage.return('A example book')

    await expect(page.getByText(RETURNED)).toBeHidden({ timeout: CLOSES_IN })
  })

  test('keeps the close button clear of a long text', async ({
    catalogPage,
    page,
  }) => {
    await page.setViewportSize({ height: 640, width: 280 })
    await catalogPage.loan('A example book')

    const text = await page.getByText(LOANED).boundingBox()
    const close = await page
      .getByRole('button', { name: 'Cerrar' })
      .boundingBox()

    expect(text).not.toBeNull()
    expect(close).not.toBeNull()
    expect(text?.height).toBeGreaterThan(30)
    expect(close?.width).toBeGreaterThanOrEqual(44)
    expect(close?.height).toBeGreaterThanOrEqual(44)
    expect((text?.x ?? 0) + (text?.width ?? 0)).toBeLessThanOrEqual(
      close?.x ?? 0,
    )
  })
})
