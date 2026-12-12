import { expect, test, useDemo } from './helpers'

test.describe('Language', () => {
  test('menus and headings follow the chosen language and it is remembered', async ({ page }) => {
    await useDemo(page)
    await page.goto('/settings')
    await page.getByText('Yorùbá', { exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Ètò', level: 1 })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'yo')

    await page.goto('/home')
    await expect(page.getByRole('heading', { name: 'Kí ló ń ṣẹlẹ̀?' })).toBeVisible()

    await page.goto('/settings')
    await page.getByText('English', { exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible()
  })
})
