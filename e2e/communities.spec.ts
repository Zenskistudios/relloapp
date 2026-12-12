import { expect, test, useDemo } from './helpers'

test.describe('Area communities', () => {
  test('find an area, join it, see it on Home, and leave', async ({ page }) => {
    await useDemo(page)
    await page.goto('/communities')
    await page.getByRole('searchbox', { name: 'Find an area' }).fill('ikeja')
    await page.getByRole('link', { name: /Ikeja/ }).first().click()

    await expect(page.getByRole('heading', { name: 'Ikeja', level: 1 })).toBeVisible()
    await expect(page.getByText('0 members')).toBeVisible()
    await page.getByRole('button', { name: 'Join', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Joined' })).toBeVisible()
    await expect(page.getByText('1 member', { exact: true })).toBeVisible()

    await page.goto('/home')
    await expect(page.getByRole('navigation', { name: 'My areas' }).getByRole('link', { name: 'Ikeja' })).toBeVisible()

    await page.goto('/community?name=' + encodeURIComponent('Ikeja, Lagos'))
    await page.getByRole('button', { name: 'Joined' }).click()
    await expect(page.getByRole('button', { name: 'Join', exact: true })).toBeVisible()
    await expect(page.getByText('0 members')).toBeVisible()
  })

  test('an unknown area says so', async ({ page }) => {
    await useDemo(page)
    await page.goto('/community?name=Nowhere')
    await expect(page.getByText('We do not know that area')).toBeVisible()
  })
})
