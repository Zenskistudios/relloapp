import { expect, test } from './helpers'

test.describe('Near me on Home', () => {
  test.use({ permissions: ['geolocation'], geolocation: { latitude: 9.0765, longitude: 7.4986 } })

  test('shows only posts from the chosen state, and can be cleared', async ({ page }) => {
    await page.goto('/home')
    await expect(page.getByText('Heavy traffic around Allen Avenue')).toBeVisible()

    await page.getByRole('button', { name: 'Show posts near me' }).click()
    await expect(page.getByText('Near me: FCT Abuja')).toBeVisible()
    await expect(page.getByText('Heavy traffic around Allen Avenue')).toHaveCount(0)

    // It is remembered the next time Home opens.
    await page.reload()
    await expect(page.getByText('Near me: FCT Abuja')).toBeVisible()

    await page.getByRole('button', { name: 'Show posts from everywhere' }).click()
    await expect(page.getByText('Heavy traffic around Allen Avenue')).toBeVisible()
  })
})
