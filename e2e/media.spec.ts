import { readFileSync } from 'node:fs'
import { card, expect, signUp, test, useDemo } from './helpers'

// A two-second clip with sound, made with ffmpeg's test pattern.
const CLIP = {
  name: 'clip.webm',
  mimeType: 'video/webm',
  buffer: readFileSync(new URL('./fixtures/clip.webm', import.meta.url)),
}
const stage = '[data-testid=story-stage]'

test('post a video and play it after a reload', async ({ page }) => {
  await signUp(page)
  await page.goto('/create')
  await page.getByRole('textbox', { name: 'Headline (optional)' }).fill('Flood on the street')
  await page.getByRole('textbox', { name: /What's happening/ }).fill('Water level this morning.')
  await page.getByText('Weather / Flood', { exact: true }).first().click()
  await page.locator('input[type=file]').setInputFiles(CLIP)
  await expect(page.locator('figure video')).toBeVisible()
  await page.getByRole('textbox', { name: 'Describe it (optional)' }).fill('Flooded street')
  await page.getByRole('button', { name: 'Publish post' }).click()
  await page.waitForURL(/\/post\?id=/)
  await page.reload()

  const video = card(page, 'Flood on the street').locator('video')
  await expect(video).toHaveAccessibleName('Flooded street')
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.videoWidth)).toBe(160)
  await video.evaluate((v: HTMLVideoElement) => {
    v.muted = true
    return v.play()
  })
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0.3)
})

test('a video story plays, pauses, has a sound switch and moves on when it ends', async ({ page }) => {
  await signUp(page)
  await page.goto('/stories/new')
  await page.locator('input[type=file]').setInputFiles(CLIP)
  await page.getByRole('button', { name: 'Share story' }).click()
  await page.waitForURL(/\/stories$/)
  await page.goto('/home')
  await page.getByRole('link', { name: /^You .*story, new$/ }).click()

  const video = page.locator(`${stage} video`)
  const time = () => video.evaluate((v: HTMLVideoElement) => v.currentTime)
  await expect.poll(time).toBeGreaterThan(0.2)
  await page.getByRole('button', { name: 'Pause' }).click()
  const stopped = await time()
  await page.waitForTimeout(600)
  expect(await time()).toBeCloseTo(stopped, 1)

  await expect(video).toHaveJSProperty('muted', true)
  await page.getByRole('button', { name: 'Turn sound on' }).click()
  await expect(video).toHaveJSProperty('muted', false)
  await page.getByRole('button', { name: 'Turn sound off' }).click()
  await expect(video).toHaveJSProperty('muted', true)

  // This is the newest story, so it plays first; when it ends the viewer moves on.
  await page.getByRole('button', { name: 'Play' }).click()
  await expect(video).toHaveCount(0, { timeout: 10_000 })
})

test('holding a story or leaving the tab pauses it', async ({ page }) => {
  await page.clock.install()
  await page.goto('/stories/view?user=sample-chioma')
  const shown = page.locator(stage)
  await expect(shown).toContainText('Chairs are set')
  await page.clock.runFor(1_000)

  const box = (await shown.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.clock.runFor(20_000)
  await expect(shown).toContainText('Chairs are set')
  await page.mouse.up()

  const setHidden = (hidden: boolean) =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => value })
      document.dispatchEvent(new Event('visibilitychange'))
    }, hidden)
  await setHidden(true)
  await page.clock.runFor(20_000)
  await expect(shown).toContainText('Chairs are set')
  await setHidden(false)
  await page.clock.runFor(8_000)
  await expect(shown).not.toContainText('Chairs are set')
})

test('visitors are asked to sign in before commenting or reporting', async ({ page }) => {
  await page.goto('/post?id=sample-post-1')
  await expect(page.getByRole('textbox', { name: 'Add a comment' })).toHaveCount(0)
  await expect(page.getByText('Sign in to join the conversation.')).toBeVisible()
  await page.getByRole('button', { name: 'Post options' }).click()
  await page.getByRole('button', { name: 'Report post' }).click()
  await expect(page).toHaveURL(/\/signin\?next=%2Fpost%3Fid%3Dsample-post-1/)
  for (const name of [/^Repost,/, /^Bookmark$/]) {
    await page.goto('/post?id=sample-post-1')
    await page.getByRole('button', { name }).click()
    await expect(page).toHaveURL(/\/signin\?next=/)
  }
  await page.goto('/stories/view?user=sample-tunde')
  await page.getByRole('button', { name: 'Report' }).click()
  await expect(page).toHaveURL(/\/signin\?next=%2Fstories%2Fview%3Fuser%3Dsample-tunde/)
})

test('the preview notice stays closed once closed', async ({ page }) => {
  await useDemo(page)
  const notice = page.getByText('The people and posts marked “Sample” are made up.')
  await expect(notice).toBeVisible()
  await page.getByRole('button', { name: 'Close this notice' }).click()
  await expect(notice).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('article').first()).toBeVisible()
  await expect(notice).toHaveCount(0)
})

test('blocked storage is explained and the app still works', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('blocked', 'SecurityError')
      },
    })
  })
  await page.goto('/home')
  await expect(page.getByText('This browser is blocking storage')).toBeVisible()
  await expect(page.getByRole('article').first()).toBeVisible()
})

test('damaged saved data is set aside, not lost, and the app opens', async ({ page }) => {
  await page.goto('/terms')
  await page.evaluate(() => localStorage.setItem('rello.v1.db', '{not json'))
  await page.goto('/home')
  await expect(page.getByRole('article')).toHaveCount(10)
  expect(await page.evaluate(() => localStorage.getItem('rello.v1.unreadable'))).toBe('{not json')
})

test('a full browser store is reported on the form', async ({ page }) => {
  await signUp(page)
  await page.goto('/create')
  await page.getByRole('textbox', { name: /What's happening/ }).fill('Will not fit')
  await page.getByText('Other', { exact: true }).first().click()
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError')
    }
  })
  await page.getByRole('button', { name: 'Publish post' }).click()
  await expect(page.getByRole('main').getByRole('alert').filter({ hasText: /storage|space|full/i })).toBeVisible()
  await expect(page.getByRole('textbox', { name: /What's happening/ })).toHaveValue('Will not fit')
})
