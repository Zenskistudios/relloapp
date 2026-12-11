import { expect, test as base, type Page } from '@playwright/test'

/** A small real PNG, used for uploads and in place of photos from the internet. */
export const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAABAAAAAKCAIAAAAy3EnLAAAAFElEQVR4nGPIcrxGEmIY1TA0NQAAFQTwoQ80fy0AAAAASUVORK5CYII=',
  'base64',
)

/** Fails any test in which the browser reports an error. */
export const test = base.extend<{ problems: string[] }>({
  problems: [
    async ({ context }, use) => {
      const problems: string[] = []
      await context.route(/images\.unsplash\.com/, (route) =>
        route.fulfill({ body: PNG, contentType: 'image/png' }),
      )
      await context.route(/api\.producthunt\.com/, (route) =>
        route.fulfill({
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="250" height="54"/>',
          contentType: 'image/svg+xml',
        }),
      )
      // Tests never call the real radio directory. A page-level route can replace this.
      await context.route(/api\.radio-browser\.info/, (route) =>
        route.fulfill({
          json: [{ stationuuid: 'x', name: 'Test Station', url_resolved: 'https://radio.test/x.mp3' }],
          headers: { 'access-control-allow-origin': '*' },
        }),
      )
      context.on('console', (message) => {
        if (message.type() === 'error') problems.push(`${message.page()?.url()} ${message.text()}`)
      })
      context.on('weberror', (error) => problems.push(error.error().message))
      await use(problems)
      expect(problems, 'browser errors').toEqual([])
    },
    { auto: true },
  ],
})

export { expect }

export const person = {
  displayName: 'Ngozi Bello',
  username: 'ngozi',
  email: 'ngozi@example.com',
  password: 'lagos2026',
}

export async function signUp(page: Page, who = person) {
  await page.goto('/signup')
  await page.getByRole('textbox', { name: 'Display name' }).fill(who.displayName)
  await page.getByRole('textbox', { name: 'Username' }).fill(who.username)
  await page.getByRole('textbox', { name: 'Email address' }).fill(who.email)
  await page.getByLabel('Password', { exact: true }).fill(who.password)
  await page.getByLabel('Confirm password', { exact: true }).fill(who.password)
  await page.getByRole('button', { name: 'Create account' }).click()
  await page.waitForURL('**/home')
}

export async function signIn(page: Page, email: string, password: string) {
  await page.goto('/signin')
  await page.getByRole('textbox', { name: 'Email address' }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
}

export async function useDemo(page: Page) {
  await page.goto('/signin')
  await page.getByRole('button', { name: 'Try the demo account' }).click()
  await page.waitForURL('**/home')
}

/** The card for one post, found by its headline. */
export const card = (page: Page, headline: string) =>
  page.getByRole('article', { name: headline, exact: true })

export async function createPost(
  page: Page,
  { headline = 'Burst pipe on Herbert Macaulay Way', body = 'Water is flooding the road near the bus stop.', category = 'Power / Water' } = {},
) {
  await page.goto('/create')
  await page.getByRole('textbox', { name: 'Headline (optional)' }).fill(headline)
  await page.getByRole('textbox', { name: /What's happening/ }).fill(body)
  await page.getByText(category, { exact: true }).first().click()
  await page.getByRole('button', { name: 'Publish post' }).click()
  await page.waitForURL(/\/post\?id=/)
  await expect(page.getByRole('heading', { name: headline })).toBeVisible()
  return new URL(page.url()).pathname + new URL(page.url()).search
}
