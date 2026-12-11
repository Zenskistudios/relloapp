import AxeBuilder from '@axe-core/playwright'
import { expect, signUp, test, useDemo } from './helpers'

const OPEN = ['/', '/signup', '/signin', '/privacy', '/terms', '/contact', '/home', '/explore', '/stories', '/post?id=sample-post-1', '/u?name=chinedu']
const MEMBER = ['/home', '/explore', '/create', '/bookmarks', '/notifications', '/stories', '/stories/new', '/u?name=adaeze', '/u?name=adaeze&tab=about', '/post?id=sample-post-1', '/settings', '/settings/profile', '/settings/password', '/settings/location', '/settings/privacy', '/settings/notifications', '/settings/report', '/trends']

test('the landing page leads into the app', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.getByRole('link', { name: 'Join RELLO' }).first().click()
  await expect(page).toHaveURL(/\/signup$/)
  await page.goto('/')
  if (await page.getByRole('button', { name: 'Open menu' }).isVisible()) {
    await page.getByRole('button', { name: 'Open menu' }).click()
  }
  await page.getByRole('link', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(/\/signin$/)
  await page.goto('/')
  await page.getByRole('link', { name: 'Explore communities' }).click()
  await expect(page).toHaveURL(/\/explore$/)
})

test('the main navigation reaches every section', async ({ page, isMobile }) => {
  await useDemo(page)
  const nav = page.getByRole('navigation', { name: 'Main' })
  const sections: Array<[string, RegExp]> = isMobile
    ? [['Explore', /\/explore$/], ['Create', /\/create$/], ['Stories', /\/stories$/], ['Profile', /\/u\?name=adaeze$/], ['Home', /\/home$/]]
    : [['Explore', /\/explore$/], ['Stories', /\/stories$/], ['Bookmarks', /\/bookmarks$/], ['Notifications', /\/notifications$/], ['Profile', /\/u\?name=adaeze$/], ['Settings', /\/settings$/], ['Home', /\/home$/]]
  await expect(nav).toHaveCount(1)
  for (const [name, url] of sections) {
    const link = nav.getByRole('link', { name: new RegExp(`^${name}`) })
    await link.click()
    await expect(page).toHaveURL(url)
    await expect(link).toHaveAttribute('aria-current', 'page')
  }
  if (!isMobile) {
    await page.getByRole('link', { name: 'Create post' }).click()
    await expect(page).toHaveURL(/\/create$/)
  }
})

test('the phone menu opens, closes and gives focus back', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'The menu button is only on small screens')
  await useDemo(page)
  const button = page.getByRole('button', { name: 'Open menu' })
  await button.click()
  const menu = page.getByRole('dialog', { name: 'Menu' })
  await expect(menu).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(menu).toHaveCount(0)
  await expect(button).toBeFocused()
  await button.click()
  await menu.getByRole('link', { name: 'Bookmarks' }).click()
  await expect(page).toHaveURL(/\/bookmarks$/)
  await expect(menu).toHaveCount(0)
  await page.goto('/home')
  await button.click()
  await menu.getByRole('button', { name: 'Sign out' }).click()
  await page.goto('/bookmarks')
  await expect(page.getByRole('heading', { name: /^Sign in to / })).toBeVisible()
})

test('closing a dialog returns focus to what opened it', async ({ page }) => {
  await useDemo(page)
  await page.goto('/settings')
  const reset = page.getByRole('button', { name: 'Reset this preview' })
  await reset.click()
  await page.keyboard.press('Escape')
  await expect(reset).toBeFocused()

  await page.goto('/post?id=sample-post-2')
  const options = page.getByRole('button', { name: 'Post options' })
  await options.click()
  await page.getByRole('button', { name: 'Report post' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(options).toBeFocused()
})

test('every internal link leads to a real page', async ({ page, request }) => {
  test.setTimeout(180_000)
  await useDemo(page)
  const links = new Set<string>()
  for (const path of [...OPEN, ...MEMBER]) {
    await page.goto(path)
    await expect(page.locator('h1').first()).toBeAttached()
    await expect(page.getByRole('status', { name: /^Loading/ })).toHaveCount(0)
    for (const href of await page.locator('a[href^="/"]').evaluateAll((all) => all.map((a) => a.getAttribute('href')!))) {
      links.add(href.split('#')[0]!)
    }
  }
  expect(links.size).toBeGreaterThan(30)
  for (const href of links) {
    expect((await request.get(href)).status(), href).toBe(200)
    await page.goto(href)
    await expect(page.locator('h1').first(), href).toBeAttached()
    await expect(page.getByRole('status', { name: /^Loading/ })).toHaveCount(0)
    await expect(page.getByRole('heading', { name: /not found|no one by that name|no longer available/i }), href).toHaveCount(0)
  }
})

test('unknown addresses show a way back', async ({ page, problems }) => {
  const response = await page.goto('/nowhere')
  expect(response!.status()).toBe(404)
  await expect(page.getByRole('heading', { name: /not found/i })).toBeVisible()
  problems.length = 0 // The browser reports the 404 itself.
  await page.getByRole('link', { name: 'Go to the feed' }).click()
  await expect(page).toHaveURL(/\/home$/)
})

for (const [who, paths] of [['a visitor', OPEN], ['a member', MEMBER]] as const) {
  test(`nothing spills sideways on small or wide screens (${who})`, async ({ page, isMobile }) => {
    test.setTimeout(120_000)
    if (who === 'a member') await useDemo(page)
    const widths = isMobile ? [320, 390] : [768, 1024, 1440]
    for (const width of widths) {
      await page.setViewportSize({ width, height: 800 })
      for (const path of paths) {
        await page.goto(path)
        await expect(page.locator('h1').first()).toBeAttached()
        await expect(page.getByRole('status', { name: /^Loading/ })).toHaveCount(0)
        const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
        expect(extra, `${path} at ${width}px`).toBeLessThanOrEqual(0)
      }
    }
  })

  test(`automated accessibility checks pass (${who})`, async ({ page }) => {
    test.setTimeout(120_000)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    if (who === 'a member') await useDemo(page)
    const found: string[] = []
    for (const path of paths) {
      await page.goto(path)
      await expect(page.locator('h1').first()).toBeAttached()
      await expect(page.getByRole('status', { name: /^Loading/ })).toHaveCount(0)
      const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
      for (const v of result.violations) {
        found.push(`${path}: ${v.id} (${v.impact}) ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)
      }
    }
    expect(found).toEqual([])
  })
}

test('the open story screen is accessible too', async ({ page }) => {
  await page.goto('/stories/view?user=sample-chinedu')
  await page.getByRole('button', { name: 'Pause' }).click()
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(result.violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([])
})

test('RELLO can be installed', async ({ page, request }) => {
  await page.goto('/')
  const href = await page.locator('link[rel=manifest]').getAttribute('href')
  const manifest = await (await request.get(href!)).json()
  expect(manifest.name).toContain('RELLO')
  expect(manifest.display).toBe('standalone')
  for (const icon of manifest.icons) {
    expect((await request.get(icon.src)).status(), icon.src).toBe(200)
  }
})

test('with no connection a friendly page appears', async ({ context, page, problems }) => {
  await signUp(page)
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller) {
      await new Promise((done) => navigator.serviceWorker.addEventListener('controllerchange', done, { once: true }))
    }
  })
  await context.setOffline(true)
  await page.goto('/explore')
  await expect(page.getByRole('heading', { name: /offline|no connection/i })).toBeVisible()
  await context.setOffline(false)
  problems.length = 0 // Losing the connection is reported by the browser.
  await page.goto('/explore')
  await expect(page.getByRole('heading', { name: 'Explore' })).toBeVisible()
})

test('links shared from the earlier version still open', async ({ page, problems }) => {
  await useDemo(page)
  for (const [old, now] of [
    ['/post/sample-post-1', /\/post\?id=sample-post-1$/],
    ['/profile/ngozi', /\/u\?name=ngozi$/],
    ['/login', /\/signin$/],
  ] as const) {
    await page.goto(old)
    await expect(page).toHaveURL(now)
  }
  // The page that forwards them answers "404", which the browser reports.
  expect(problems.filter((p) => !p.includes('404'))).toEqual([])
  problems.length = 0
})
