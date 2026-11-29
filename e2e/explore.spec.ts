import { expect, test } from './helpers'

test('search from the home screen opens results', async ({ page }) => {
  await page.goto('/home')
  const box = page.getByRole('searchbox', { name: 'Search posts, people and places' })
  await box.fill('reading club')
  await box.press('Enter')
  await expect(page).toHaveURL(/\/explore\?q=reading(\+|%20)club/)
  await expect(page.getByRole('heading', { name: 'Search results (1)' })).toBeVisible()
  await page.getByRole('link', { name: 'Free reading club on Saturday' }).click()
  await expect(page).toHaveURL(/sample-post-4/)
  await page.getByRole('button', { name: 'Go back' }).click()
  await expect(box).toHaveValue('reading club')
})

test('typing filters, people and places are found, and clearing works', async ({ page }) => {
  await page.goto('/explore')
  await expect(page.getByRole('heading', { name: 'Latest posts (10)' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Browse by category' })).toBeVisible()
  const box = page.getByRole('searchbox', { name: 'Search posts, people and places' })

  await box.fill('tunde')
  await expect(page.getByRole('heading', { name: 'People' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Tunde Adebayo @tunde_a/ })).toBeVisible()

  await box.fill('surul')
  await page.getByRole('button', { name: 'Surulere, Lagos' }).click()
  await expect(page).toHaveURL(/location=Surulere/)
  await expect(page.getByRole('heading', { name: 'Search results (2)' })).toBeVisible()

  await page.getByRole('button', { name: 'Clear search and filters' }).click()
  await expect(page.getByRole('heading', { name: 'Latest posts (10)' })).toBeVisible()

  await box.fill('qqqq')
  await expect(page.getByRole('heading', { name: 'No posts found' })).toBeVisible()
  await page.getByRole('button', { name: 'Clear search', exact: true }).click()
  await expect(box).toHaveValue('')
})

test('category cards, location and search work together, newest first', async ({ page }) => {
  await page.goto('/explore')
  await page.getByRole('button', { name: /^Traffic \/ Roads/ }).click()
  await expect(page.getByRole('heading', { name: 'Search results (2)' })).toBeVisible()
  const titles = page.getByRole('article').getByRole('heading')
  await expect(titles).toHaveText(['Heavy traffic around Allen Avenue', 'Road repairs have narrowed one lane'])
  await page.getByRole('combobox', { name: 'Location' }).selectOption('Maryland, Lagos')
  await expect(titles).toHaveText(['Road repairs have narrowed one lane'])
  await page.getByRole('combobox', { name: 'Location' }).selectOption('FCT Abuja')
  await expect(page.getByRole('heading', { name: 'No posts found' })).toBeVisible()
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(page.getByRole('heading', { name: 'Latest posts (10)' })).toBeVisible()
})
