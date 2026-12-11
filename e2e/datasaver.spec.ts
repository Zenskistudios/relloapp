import { expect, signUp, test } from './helpers'

test('with data saver on, photos wait for a tap', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('rello-data-saver', 'on'))
  const photoRequests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('images.unsplash.com')) photoRequests.push(request.url())
  })

  await page.goto('/post?id=sample-post-1')
  const hold = page.getByRole('button', { name: /Tap to load photo/ })
  await expect(hold).toBeVisible()
  expect(photoRequests).toEqual([])

  await hold.click()
  await expect(page.getByRole('img', { name: /yellow tricycle/ })).toBeVisible()
  expect(photoRequests.length).toBeGreaterThan(0)
})

test('without it, photos load straight away', async ({ page }) => {
  await page.goto('/post?id=sample-post-1')
  await expect(page.getByRole('img', { name: /yellow tricycle/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Tap to load photo/ })).toHaveCount(0)
})

test('the setting can be switched in Settings and is remembered', async ({ page }) => {
  await signUp(page)
  await page.goto('/settings')
  const toggle = page.getByRole('switch', { name: 'Data saver' })
  await expect(toggle).toHaveAttribute('aria-checked', 'false')
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-checked', 'true')

  await page.goto('/post?id=sample-post-1')
  await expect(page.getByRole('button', { name: /Tap to load photo/ })).toBeVisible()

  await page.goto('/settings')
  await page.getByRole('switch', { name: 'Data saver' }).click()
  await page.goto('/post?id=sample-post-1')
  await expect(page.getByRole('img', { name: /yellow tricycle/ })).toBeVisible()
})
