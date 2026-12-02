/** The app against a real database (see server.mjs): what people share, others see. */
import { crc32 } from 'node:zlib'
import { expect, test as base, type Browser, type BrowserContext, type Page } from '@playwright/test'
import { PNG, card } from '../helpers'

const SERVER = 'http://127.0.0.1:4410'

const problems: string[] = []

function watch(context: BrowserContext) {
  context.on('console', (message) => {
    // The browser logs every refused request; the tests check what the app then says.
    if (message.type() !== 'error' || message.text().startsWith('Failed to load resource')) return
    problems.push(`${message.page()?.url()} ${message.text()}`)
  })
  context.on('weberror', (error) => problems.push(error.error().message))
  // A 500 means the app asked the server for something that went badly wrong.
  context.on('response', (response) => {
    if (response.url().startsWith(SERVER) && response.status() >= 500) {
      problems.push(`${response.status()} ${response.url()}`)
    }
  })
  return context.route(/images\.unsplash\.com/, (route) =>
    route.fulfill({ body: PNG, contentType: 'image/png' }),
  )
}

const test = base.extend<{ clean: void }>({
  clean: [
    async ({ context, request }, use) => {
      expect((await request.post(`${SERVER}/test/reset`)).ok()).toBe(true)
      problems.length = 0
      await watch(context)
      await use()
      expect(problems, 'browser errors').toEqual([])
    },
    { auto: true },
  ],
})

async function sql<Row = Record<string, unknown>>(page: Page, text: string, values: unknown[] = []) {
  const response = await page.request.post(`${SERVER}/test/sql`, { data: { sql: text, values } })
  expect(response.ok()).toBe(true)
  return (await response.json()) as Row[]
}

const storedFiles = async (page: Page) =>
  (await (await page.request.get(`${SERVER}/test/files`)).json()) as string[]

const mailedLink = async (page: Page, to: string) => {
  const response = await page.request.get(`${SERVER}/test/mail?to=${encodeURIComponent(to)}`)
  return ((await response.json()) as { link: string }).link
}

interface Person {
  name: string
  username: string
  email: string
  password: string
}
const ngozi: Person = { name: 'Ngozi Bello', username: 'ngozi', email: 'ngozi@example.com', password: 'lagos2026' }
const emeka: Person = { name: 'Emeka Udo', username: 'emeka', email: 'emeka@example.com', password: 'enugu2026' }

async function fillSignUp(page: Page, who: Person) {
  await page.goto('/signup')
  await page.getByRole('textbox', { name: 'Display name' }).fill(who.name)
  await page.getByRole('textbox', { name: 'Username' }).fill(who.username)
  await page.getByRole('textbox', { name: 'Email address' }).fill(who.email)
  await page.getByLabel('Password', { exact: true }).fill(who.password)
  await page.getByLabel('Confirm password', { exact: true }).fill(who.password)
  await page.getByRole('button', { name: 'Create account' }).click()
}

async function signUp(page: Page, who: Person) {
  await fillSignUp(page, who)
  await page.waitForURL('**/home')
}

async function signIn(page: Page, email: string, password: string) {
  await page.goto('/signin')
  await page.getByRole('textbox', { name: 'Email address' }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
}

async function withGoogle(page: Page) {
  await page.goto('/signin')
  await page.getByRole('button', { name: 'Continue with Google' }).click()
  await page.waitForURL('**/home')
}

/** A second person, on a device of their own. */
async function another(browser: Browser, who: Person) {
  const context = await browser.newContext({ baseURL: test.info().project.use.baseURL! })
  await watch(context)
  const page = await context.newPage()
  await signUp(page, who)
  return page
}

async function publish(page: Page, headline: string, photo?: Buffer) {
  await page.goto('/create')
  await page.getByRole('textbox', { name: 'Headline (optional)' }).fill(headline)
  await page.getByRole('textbox', { name: /What's happening/ }).fill(`About ${headline}.`)
  if (photo) {
    await page.locator('input[type=file]').setInputFiles({ name: 'p.png', mimeType: 'image/png', buffer: photo })
    await page.getByRole('textbox', { name: 'Describe it (optional)' }).fill('The scene')
  }
  await page.getByText('Traffic / Roads', { exact: true }).first().click()
  await page.getByRole('combobox', { name: 'Location (optional)' }).selectOption('Yaba, Lagos')
  await page.getByRole('button', { name: 'Publish post' }).click()
  await page.waitForURL(/\/post\?id=/)
  await expect(page.getByRole('heading', { name: headline })).toBeVisible()
  return new URL(page.url()).pathname + new URL(page.url()).search
}

/** The test picture with a hidden note in it, standing in for camera details. */
function withHiddenNote(png: Buffer, note: string) {
  const data = Buffer.from(`Comment\0${note}`, 'latin1')
  const type = Buffer.from('tEXt')
  const chunk = Buffer.alloc(12 + data.length)
  chunk.writeUInt32BE(data.length, 0)
  type.copy(chunk, 4)
  data.copy(chunk, 8)
  chunk.writeUInt32BE(crc32(Buffer.concat([type, data])), 8 + data.length)
  // After the signature (8 bytes) and the header chunk (25 bytes).
  return Buffer.concat([png.subarray(0, 33), chunk, png.subarray(33)])
}

test('an empty board is honest and offers only the real ways in', async ({ page }) => {
  await page.goto('/home')
  await expect(page.getByRole('heading', { name: 'Nothing here yet' })).toBeVisible()
  await expect(page.getByText('Preview.', { exact: false })).toHaveCount(0)
  await page.goto('/signin')
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Try the demo account' })).toHaveCount(0)
  await expect(page.getByText('saved only in this browser')).toHaveCount(0)
  await page.goto('/privacy')
  await expect(page.getByText('Supabase', { exact: true })).toBeVisible()
  await expect(page.getByText('preview', { exact: false })).toHaveCount(0)
  await page.goto('/')
  await expect(page.getByText('Preview version')).toHaveCount(0)
  await page.goto('/explore')
  await expect(page.getByRole('main')).toBeVisible()
  await page.goto('/post?id=not-a-real-post')
  await expect(page.getByRole('heading', { name: 'Post not found' })).toBeVisible()
  await page.goto('/u?name=nobody')
  await expect(page.getByRole('heading', { name: 'No one by that name' })).toBeVisible()
})

test('Google sign-in returns you to where you were, and stays', async ({ page }) => {
  await page.goto('/create')
  await page.getByRole('link', { name: 'Sign in' }).last().click()
  await page.getByRole('button', { name: 'Continue with Google' }).click()
  await page.waitForURL('**/create')
  await expect(page.getByRole('button', { name: 'Publish post' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Publish post' })).toBeVisible()
  await page.goto('/profile')
  await expect(page.getByRole('heading', { name: 'Ada Eze' })).toBeVisible()
  await page.goto('/settings')
  await expect(page.getByText('ada.google@example.com')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Change password' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Reset this preview' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.waitForURL((url) => url.pathname === '/')
  await page.goto('/settings')
  await expect(page.getByRole('heading', { name: 'Sign in to change your settings' })).toBeVisible()
})

test('an unfinished sign-in says so', async ({ page }) => {
  await page.goto('/auth/callback')
  await expect(page.getByText('Sign-in didn’t finish.', { exact: false })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Try again' })).toBeVisible()
})

test('email sign-up, taken names, wrong passwords and signing back in', async ({ page }) => {
  await signUp(page, ngozi)
  await page.goto('/profile')
  await expect(page).toHaveURL(/\/u\?name=ngozi$/)
  await page.goto('/settings')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.waitForURL((url) => url.pathname === '/')

  await fillSignUp(page, { ...emeka, username: 'ngozi' })
  await expect(page.getByText('That username is taken.')).toBeVisible()
  await fillSignUp(page, { ...emeka, email: ngozi.email })
  await expect(page.getByText('There is already an account with that email.')).toBeVisible()

  await signIn(page, ngozi.email, 'wrong-pass1')
  await expect(page.getByText('Email or password is incorrect.')).toBeVisible()
  await signIn(page, ngozi.email, ngozi.password)
  await page.waitForURL('**/home')
})

test('an address that must be confirmed finishes through the emailed link', async ({ page }) => {
  await fillSignUp(page, { ...ngozi, email: 'ngozi@confirm.test' })
  await expect(page.getByText('Check your email.', { exact: false })).toBeVisible()
  await page.goto(await mailedLink(page, 'ngozi@confirm.test'))
  await page.waitForURL('**/home')
  await page.goto('/profile')
  await expect(page).toHaveURL(/\/u\?name=ngozi$/)
})

test('a forgotten password can be replaced', async ({ page }) => {
  await signUp(page, ngozi)
  await page.goto('/settings')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.waitForURL((url) => url.pathname === '/')

  await page.goto('/signin')
  await page.getByRole('link', { name: 'Forgotten your password?' }).click()
  // The page may not be ready the first time: try again until it takes the address.
  await expect(async () => {
    await page.getByRole('textbox', { name: 'Email address' }).fill(ngozi.email)
    await page.getByRole('button', { name: 'Send me a link' }).click()
    await expect(page.getByText('If there is an account', { exact: false })).toBeVisible({ timeout: 2000 })
  }).toPass()
  await page.goto(await mailedLink(page, ngozi.email))
  await page.getByLabel('New password', { exact: true }).fill('abuja2027')
  await page.getByRole('button', { name: 'Save new password' }).click()
  await page.waitForURL('**/home')
  await page.goto('/settings')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.waitForURL((url) => url.pathname === '/')
  await signIn(page, ngozi.email, 'abuja2027')
  await page.waitForURL('**/home')
})

test('a photo post is cleaned, shared, edited and deleted', async ({ page, browser }) => {
  await signUp(page, ngozi)
  const secret = 'GPS-6.5095N-3.3711E'
  const original = withHiddenNote(PNG, secret)
  expect(original.includes(secret)).toBe(true)
  const path = await publish(page, 'Tanker blocking the road', original)

  const files = await storedFiles(page)
  expect(files).toHaveLength(1)
  expect(files[0]).toMatch(/^media\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.jpg$/)
  const stored = await (await page.request.get(`${SERVER}/storage/v1/object/public/${files[0]}`)).body()
  expect(stored.subarray(0, 2).toString('hex')).toBe('ffd8')
  expect(stored.includes(secret)).toBe(false)

  // Someone with no account sees it, picture and all.
  const visitor = await browser.newContext({ baseURL: test.info().project.use.baseURL! })
  await watch(visitor)
  const seen = await visitor.newPage()
  await seen.goto('/home')
  const photo = card(seen, 'Tanker blocking the road').getByRole('img', { name: 'The scene' })
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(16)
  await seen.goto('/explore?q=tanker+yaba')
  await expect(seen.getByRole('main').getByText('Tanker blocking the road').first()).toBeVisible()

  await page.getByRole('button', { name: 'Post options' }).click()
  await page.getByRole('link', { name: 'Edit post' }).click()
  await page.getByRole('textbox', { name: 'Headline (optional)' }).fill('Tanker moved')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page).toHaveURL(path)
  await expect(card(page, 'Tanker moved').getByText('Edited', { exact: false }).first()).toBeVisible()
  await expect(card(page, 'Tanker moved').getByRole('img', { name: 'The scene' })).toBeVisible()
  expect(await storedFiles(page)).toEqual(files)

  await page.getByRole('button', { name: 'Post options' }).click()
  await page.getByRole('button', { name: 'Delete post' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete post' }).click()
  await expect(page).toHaveURL(/\/home$/)
  await expect(card(page, 'Tanker moved')).toHaveCount(0)
  await expect.poll(() => storedFiles(page)).toEqual([])
  await visitor.close()
})

test('two people: likes, comments, reposts, bookmarks and notifications', async ({ page, browser }) => {
  await signUp(page, ngozi)
  const path = await publish(page, 'Water is back')
  const second = await another(browser, emeka)
  await second.goto(path)
  for (const name of [/^Like,/, /^Repost,/, 'Bookmark']) {
    const button = second.getByRole('button', { name })
    await button.click()
    await expect(button).toHaveAttribute('aria-pressed', 'true')
  }
  await second.getByRole('textbox', { name: 'Add a comment' }).fill('Thanks, confirmed here too.')
  await second.getByRole('button', { name: 'Post comment' }).click()
  await expect(second.getByRole('heading', { name: 'Comments (1)' })).toBeVisible()
  await second.reload()
  await expect(second.getByRole('button', { name: /^Like,/ })).toHaveAccessibleName('Like, 1 like')
  await second.goto('/bookmarks')
  await expect(second.getByRole('article')).toHaveCount(1)
  await second.goto('/u?name=emeka')
  await expect(second.getByText('You reposted')).toBeVisible()

  await page.goto('/home')
  await page.getByRole('link', { name: /Notifications.*3 new/ }).first().click()
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(3)
  await page.getByRole('link', { name: /commented on your post/ }).click()
  await expect(page.getByText('Thanks, confirmed here too.')).toBeVisible()
  // The writer of the post may remove a comment under it.
  await page.getByRole('button', { name: 'Delete comment by Emeka Udo' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete comment' }).click()
  await expect(page.getByRole('heading', { name: 'Comments (0)' })).toBeVisible()
  await page.goto('/bookmarks')
  await expect(page.getByRole('heading', { name: 'No bookmarks yet' })).toBeVisible()
  await second.context().close()
})

test('profile, privacy and location settings hold for other people', async ({ page, browser }) => {
  await signUp(page, ngozi)
  await page.goto('/settings/profile')
  await page.getByRole('textbox', { name: 'Bio' }).fill('Reporting from Surulere.')
  await page.getByRole('combobox', { name: 'Location (optional)' }).selectOption('Surulere, Lagos')
  await page.locator('input[type=file]').nth(1).setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: PNG })
  await page.getByRole('button', { name: 'Save profile' }).click()
  await expect(page).toHaveURL(/\/u\?name=ngozi$/)
  await expect(page.getByText('Reporting from Surulere.')).toBeVisible()
  await expect(page.locator('main img[src*="/storage/v1/object/public/media/"]').first()).toBeVisible()
  const path = await publish(page, 'Light is out')

  await page.goto('/settings/privacy')
  for (const label of ['Show my location on my profile', 'Allow comments on my posts']) {
    const toggle = page.getByRole('switch', { name: label })
    await toggle.click()
    await expect(toggle).not.toBeChecked()
  }
  await page.goto('/settings/location')
  await page.getByRole('combobox', { name: 'Default location for new posts' }).selectOption('Lekki, Lagos')
  await page.getByRole('button', { name: 'Save location' }).click()
  await expect(page.getByText('Location saved.')).toBeVisible()
  await page.goto('/create')
  await expect(page.getByRole('combobox', { name: 'Location (optional)' })).toHaveValue('Lekki, Lagos')
  await page.goto('/u?name=ngozi&tab=about')
  await expect(page.getByRole('main').getByText('Surulere, Lagos').first()).toBeVisible()

  const second = await another(browser, emeka)
  await second.goto('/u?name=ngozi&tab=about')
  await expect(second.getByText('Not shared')).toBeVisible()
  await expect(second.getByText('Surulere, Lagos')).toHaveCount(0)
  await second.goto(path)
  await expect(second.getByText('The writer has turned comments off for this post.')).toBeVisible()
  await second.context().close()
})

test('stories reach other people, are marked watched and can be deleted', async ({ page, browser }) => {
  await signUp(page, ngozi)
  await page.goto('/stories/new')
  await page.getByRole('textbox', { name: 'Your update' }).fill('Road is clear now')
  await page.getByText('Traffic / Roads', { exact: true }).first().click()
  await page.getByRole('button', { name: 'Share story' }).click()
  await page.waitForURL(/\/stories$/)
  await expect(page.getByText('Expires in 23h')).toBeVisible()

  const second = await another(browser, emeka)
  await second.goto('/home')
  await second.getByRole('link', { name: /^Ngozi .*story, new$/ }).click()
  await expect(second.locator('[data-testid=story-stage]')).toContainText('Road is clear now')
  await expect.poll(async () => (await sql(second, 'select * from public.story_views')).length).toBe(1)
  await second.goto('/home')
  await expect(second.getByRole('link', { name: /^Ngozi .*story, watched$/ })).toBeVisible()

  await page.goto('/home')
  await page.getByRole('link', { name: /^You .*story/ }).click()
  await page.getByRole('button', { name: 'Pause' }).click()
  await page.getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete story' }).click()
  await expect(page).toHaveURL(/\/stories$/)
  await expect(page.getByText('Road is clear now')).toHaveCount(0)
  await second.context().close()
})

test('a report reaches the owner, who can hide the post and block the writer', async ({ page, browser }) => {
  await signUp(page, ngozi)
  const path = await publish(page, 'Buy cheap data here')
  const second = await another(browser, emeka)
  await second.goto(path)
  await second.getByRole('button', { name: 'Post options' }).click()
  await second.getByRole('button', { name: 'Report post' }).click()
  const dialog = second.getByRole('dialog')
  await dialog.getByRole('radio', { name: 'Spam or scam' }).check()
  await dialog.getByRole('button', { name: 'Send report' }).click()
  await expect(dialog.getByText('has been sent to the people who run RELLO', { exact: false })).toBeVisible()

  const queue = await sql<{ content_id: string; words_now: string }>(page, 'select * from private.report_queue')
  expect(queue).toHaveLength(1)
  await sql(page, 'select private.hide($1)', [queue[0]!.content_id])
  await second.goto(path)
  await expect(second.getByRole('heading', { name: 'Post not found' })).toBeVisible()

  await sql(page, "select private.block_user('ngozi', 'spam')")
  await page.goto('/create')
  await page.getByRole('textbox', { name: /What's happening/ }).fill('Again')
  await page.getByText('Other', { exact: true }).first().click()
  await page.getByRole('button', { name: 'Publish post' }).click()
  await expect(page.getByText('Your account has been blocked from posting.')).toBeVisible()
  await second.context().close()
})

test('posting too fast is explained and nothing typed is lost', async ({ page }) => {
  await signUp(page, ngozi)
  for (const n of [1, 2, 3]) await publish(page, `Update ${n}`)
  await page.goto('/create')
  await page.locator('input[type=file]').setInputFiles({ name: 'p.png', mimeType: 'image/png', buffer: PNG })
  await page.getByRole('textbox', { name: /What's happening/ }).fill('A fourth update')
  await page.getByText('Other', { exact: true }).first().click()
  await page.getByRole('button', { name: 'Publish post' }).click()
  await expect(page.getByText('You are going too fast.', { exact: false })).toBeVisible()
  await expect(page.getByRole('textbox', { name: /What's happening/ })).toHaveValue('A fourth update')
  // The photo of the refused post was removed again.
  await expect.poll(() => storedFiles(page)).toEqual([])
})

test('losing the connection is explained and can be retried', async ({ page }) => {
  await page.route(`${SERVER}/rest/**`, (route) => route.abort())
  await page.goto('/home')
  await expect(page.getByText('Could not reach RELLO.', { exact: false }).first()).toBeVisible()
  await page.unroute(`${SERVER}/rest/**`)
  const feed = page.getByRole('alert').filter({ hasText: 'This did not load' })
  await feed.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('heading', { name: 'Nothing here yet' })).toBeVisible()
})

test('change password, then delete the account and everything in it', async ({ page }) => {
  await signUp(page, ngozi)
  await publish(page, 'Short lived', PNG)
  await page.goto('/settings/password')
  await page.getByLabel('Current password', { exact: true }).fill('not-it-123')
  await page.getByLabel('New password', { exact: true }).fill('kano20277')
  await page.getByLabel('Confirm new password', { exact: true }).fill('kano20277')
  await page.getByRole('button', { name: 'Change password' }).click()
  await expect(page.getByText('That password is incorrect.')).toBeVisible()
  await page.getByLabel('Current password', { exact: true }).fill(ngozi.password)
  await page.getByRole('button', { name: 'Change password' }).click()
  await expect(page.getByText('Password changed.')).toBeVisible()

  await page.goto('/settings/privacy')
  await page.getByRole('button', { name: 'Delete my account' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Your password', { exact: true }).fill('kano20277')
  await dialog.getByRole('button', { name: 'Delete my account' }).click()
  await expect(page.getByText('Your account has been deleted.')).toBeVisible()
  expect(await sql(page, 'select * from public.profiles')).toEqual([])
  expect(await sql(page, 'select * from public.posts')).toEqual([])
  expect(await storedFiles(page)).toEqual([])
  await page.goto('/settings')
  await expect(page.getByRole('heading', { name: 'Sign in to change your settings' })).toBeVisible()
})

test('a Google account is deleted by typing its username', async ({ page }) => {
  await withGoogle(page)
  const [me] = await sql<{ handle: string }>(page, 'select handle from public.profiles')
  await page.goto('/settings/privacy')
  await page.getByRole('button', { name: 'Delete my account' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('textbox', { name: 'Type your username to confirm' }).fill('someone')
  await dialog.getByRole('button', { name: 'Delete my account' }).click()
  await expect(dialog.getByText('That is not your username.')).toBeVisible()
  await dialog.getByRole('textbox', { name: 'Type your username to confirm' }).fill(me!.handle)
  await dialog.getByRole('button', { name: 'Delete my account' }).click()
  await expect(page.getByText('Your account has been deleted.')).toBeVisible()
  expect(await sql(page, 'select * from public.profiles')).toEqual([])
})

test('a post whose confirmation is lost keeps its photo', async ({ page }) => {
  await signUp(page, ngozi)
  // The database saves the post, but the answer never reaches the phone.
  await page.route(`${SERVER}/rest/v1/rpc/app_create_post`, async (route) => {
    await route.fetch()
    await route.abort()
  })
  await page.goto('/create')
  await page.locator('input[type=file]').setInputFiles({ name: 'p.png', mimeType: 'image/png', buffer: PNG })
  await page.getByRole('textbox', { name: /What's happening/ }).fill('Saved despite the network')
  await page.getByText('Other', { exact: true }).first().click()
  await page.getByRole('button', { name: 'Publish post' }).click()
  await expect(page.getByText('Could not reach RELLO.', { exact: false })).toBeVisible()
  await page.goto('/home')
  const saved = card(page, 'Post by Ngozi Bello')
  await expect(saved).toContainText('Saved despite the network')
  await expect
    .poll(() =>
      saved
        .locator('img[src*="/storage/v1/object/public/media/"]')
        .evaluate((img: HTMLImageElement) => img.naturalWidth),
    )
    .toBe(16)
  expect(await storedFiles(page)).toHaveLength(1)
})

test('deleting an account does not erase what the owner removed', async ({ page, browser }) => {
  await signUp(page, ngozi)
  const path = await publish(page, 'Against the rules', PNG)
  const second = await another(browser, emeka)
  await second.goto(path)
  await second.getByRole('button', { name: 'Post options' }).click()
  await second.getByRole('button', { name: 'Report post' }).click()
  await second.getByRole('dialog').getByRole('radio', { name: 'Spam or scam' }).check()
  await second.getByRole('dialog').getByRole('button', { name: 'Send report' }).click()
  await expect(second.getByRole('dialog').getByText('has been sent', { exact: false })).toBeVisible()
  await sql(page, 'select private.hide(content_id) from private.report_queue')
  const kept = await storedFiles(page)

  await publish(page, 'An ordinary post', PNG)
  await page.goto('/settings/privacy')
  await page.getByRole('button', { name: 'Delete my account' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Your password', { exact: true }).fill(ngozi.password)
  await dialog.getByRole('button', { name: 'Delete my account' }).click()
  await expect(page.getByText('Your account has been deleted.')).toBeVisible()

  expect(await sql(page, 'select * from public.posts')).toEqual([])
  expect(await storedFiles(page)).toEqual(kept)
  const [record] = await sql<{ author_handle: string; words: string }>(
    page,
    'select author_handle, words from private.removed_content',
  )
  expect(record).toEqual({ author_handle: 'ngozi', words: 'Against the rules | About Against the rules.' })
  await second.context().close()
})

test('an account is not closed while one of its files cannot be removed', async ({ page }) => {
  await signUp(page, ngozi)
  await publish(page, 'With a photo', PNG)
  await page.route(`${SERVER}/storage/v1/object/media`, (route) => route.abort())
  await page.goto('/settings/privacy')
  await page.getByRole('button', { name: 'Delete my account' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Your password', { exact: true }).fill(ngozi.password)
  await dialog.getByRole('button', { name: 'Delete my account' }).click()
  await expect(dialog.getByText('your account is still open', { exact: false })).toBeVisible()
  expect(await sql(page, 'select * from public.profiles')).toHaveLength(1)

  await page.unroute(`${SERVER}/storage/v1/object/media`)
  await dialog.getByRole('button', { name: 'Delete my account' }).click()
  await expect(page.getByText('Your account has been deleted.')).toBeVisible()
  expect(await storedFiles(page)).toEqual([])
})
