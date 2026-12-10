import { expect, signUp, test } from './helpers'

const theme = (page: import('@playwright/test').Page) =>
  page.evaluate(() => document.documentElement.dataset.theme)

test.describe('light and dark', () => {
  test.use({ colorScheme: 'light' })

  test('follows the phone, can be switched by hand, and is remembered', async ({ page }) => {
    await signUp(page)
    expect(await theme(page)).toBe('light')

    await page.goto('/settings')
    await page.getByText('Dark', { exact: true }).click()
    await expect.poll(() => theme(page)).toBe('dark')

    // Still dark after a reload, with no flash of the light page.
    await page.reload()
    expect(await theme(page)).toBe('dark')

    await page.getByText('Auto', { exact: true }).click()
    await expect.poll(() => theme(page)).toBe('light')
  })
})

test.describe('a phone set to dark', () => {
  test.use({ colorScheme: 'dark' })

  test('opens dark without being asked', async ({ page }) => {
    await page.goto('/home')
    expect(await theme(page)).toBe('dark')
    // The landing page keeps its own light artwork.
    await page.goto('/')
    await expect(page.locator('[data-theme=light]').first()).toBeVisible()
  })
})
