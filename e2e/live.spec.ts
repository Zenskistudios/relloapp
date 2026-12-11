import { expect, signUp, test } from './helpers'

/** A tiny silent audio file, so a "station" can really play without the internet. */
const SILENCE = Buffer.from(
  'UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=',
  'base64',
)

const directory = [
  {
    stationuuid: 'one',
    name: 'Test FM Lagos',
    url_resolved: 'https://radio.test/one.wav',
    tags: 'news,talk',
    state: 'Lagos',
  },
  { stationuuid: 'two', name: 'Gospel Hour', url_resolved: 'https://radio.test/two.wav', tags: 'gospel' },
  { stationuuid: 'bad', name: 'Plain HTTP', url_resolved: 'http://radio.test/bad.wav' },
]

test.beforeEach(async ({ page }) => {
  await page.route('**/json/stations/search**', (route) =>
    route.fulfill({
      json: directory,
      headers: { 'access-control-allow-origin': '*' },
    }),
  )
  await page.route('https://radio.test/**', (route) =>
    route.fulfill({ body: SILENCE, contentType: 'audio/wav' }),
  )
})

test('radio lists secure stations, plays one, and keeps playing on other pages', async ({ page }) => {
  await signUp(page)
  await page.goto('/radio')
  await expect(page.getByRole('button', { name: 'Play Test FM Lagos' })).toBeVisible()
  await expect(page.getByText('Plain HTTP')).toHaveCount(0)

  await page.getByRole('button', { name: 'Play Test FM Lagos' }).click()
  const player = page.getByRole('region', { name: 'Radio player' })
  await expect(player).toContainText('Test FM Lagos')

  // Moving to another page does not stop the player.
  await page.getByRole('link', { name: 'Explore' }).first().click()
  await expect(player).toContainText('Test FM Lagos')
  await expect(player.getByRole('button', { name: /Pause radio|Play radio/ })).toBeVisible()

  await player.getByRole('button', { name: 'Turn the radio off' }).click()
  await expect(player).toHaveCount(0)
})

test('searching narrows the list', async ({ page }) => {
  await signUp(page)
  await page.goto('/radio')
  await page.getByLabel('Find a station').fill('gospel')
  await expect(page.getByRole('button', { name: 'Play Gospel Hour' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Play Test FM Lagos' })).toHaveCount(0)
})

test('a directory that cannot be reached shows a clear message and a retry', async ({ page }) => {
  await page.unroute('**/json/stations/search**')
  await page.route('**/json/stations/search**', (route) =>
    route.fulfill({ body: 'not a list', headers: { 'access-control-allow-origin': '*' } }),
  )
  await signUp(page)
  await page.goto('/radio')
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
})

test('the Live now board shows counts, and a new post appears on it', async ({ page }) => {
  await signUp(page)
  await page.goto('/trends')
  await expect(page.getByRole('heading', { name: 'Live now' })).toBeVisible()
  await expect(page.getByText('posts in the last 24 hours')).toBeVisible()

  await page.goto('/create')
  await page.getByRole('textbox', { name: 'Headline (optional)' }).fill('Flood near the market')
  await page.getByRole('textbox', { name: /What's happening/ }).fill('Water is rising fast near the market road')
  await page.getByText('Weather / Flood', { exact: true }).first().click()
  await page.getByRole('combobox', { name: 'Location (optional)' }).selectOption('Yaba, Lagos')
  await page.getByRole('button', { name: 'Preview' }).click()
  await page.getByRole('button', { name: 'Publish' }).click()
  await page.waitForURL(/\/post\?id=/)

  await page.goto('/trends')
  await expect(page.getByText('Flood near the market')).toBeVisible()
})
