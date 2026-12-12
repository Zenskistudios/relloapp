import { expect, test, useDemo } from './helpers'

test.describe('Keep my area up to date', () => {
  test.use({ permissions: ['geolocation'], geolocation: { latitude: 9.0765, longitude: 7.4986 } })

  test('is off by default, follows the phone when on, and stops when cleared', async ({ page, context }) => {
    await useDemo(page)
    await page.goto('/settings/location')
    const toggle = page.getByRole('switch', { name: 'Keep my area up to date' })
    await expect(toggle).toHaveAttribute('aria-checked', 'false')
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-checked', 'true')

    await page.goto('/home')
    await expect(page.getByText('Near me: FCT Abuja')).toBeVisible()

    // The person travels to Lagos and opens the app again.
    await context.setGeolocation({ latitude: 6.6018, longitude: 3.3515 })
    await page.reload()
    await expect(page.getByText('Near me: Lagos')).toBeVisible()

    // Clearing the filter also switches the setting off.
    await page.getByRole('button', { name: 'Show posts from everywhere' }).click()
    await page.goto('/settings/location')
    await expect(page.getByRole('switch', { name: 'Keep my area up to date' })).toHaveAttribute('aria-checked', 'false')
  })
})
