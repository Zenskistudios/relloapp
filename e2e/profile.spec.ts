import { PNG, card, createPost, expect, person, signIn, signUp, test, useDemo } from './helpers'
import type { Page } from '@playwright/test'

const other = { displayName: 'Emeka Udo', username: 'emeka', email: 'emeka@example.com', password: 'enugu2026' }

async function signOut(page: Page) {
  await page.goto('/settings')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.waitForURL((url) => url.pathname === '/')
}

test('edit profile: checks, photos, new username, and it all shows', async ({ page }) => {
  await signUp(page)
  await createPost(page)
  await page.goto('/profile')
  await page.getByRole('link', { name: 'Edit profile' }).click()

  const name = page.getByRole('textbox', { name: 'Display name' })
  const username = page.getByRole('textbox', { name: 'Username' })
  await name.fill('')
  await username.fill('a b')
  await page.getByRole('button', { name: 'Save profile' }).click()
  await expect(page.getByText('Enter your display name.')).toBeVisible()
  await expect(page.getByText('Use only letters, numbers and underscores.')).toBeVisible()
  await expect(name).toBeFocused()

  await name.fill('Ngozi B.')
  await username.fill('chioma')
  await page.getByRole('button', { name: 'Save profile' }).click()
  await expect(page.getByText('That username is taken.')).toBeVisible()

  await username.fill('ngozi_b')
  await page.getByRole('textbox', { name: 'Bio' }).fill('Reporting from Surulere.')
  await page.getByRole('combobox', { name: 'Location (optional)' }).selectOption('Surulere, Lagos')
  const files = page.locator('input[type=file]')
  await files.nth(0).setInputFiles({ name: 'cover.png', mimeType: 'image/png', buffer: PNG })
  await files.nth(1).setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: PNG })
  await page.getByRole('button', { name: 'Save profile' }).click()

  await expect(page).toHaveURL(/\/u\?name=ngozi_b$/)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Ngozi B.' })).toBeVisible()
  await expect(page.getByText('Reporting from Surulere.')).toBeVisible()
  // Cover, large avatar and the avatar on the post all come from the saved files.
  await expect.poll(() => page.locator('main img[src^="blob:"]').count()).toBeGreaterThanOrEqual(3)
  await expect(card(page, 'Burst pipe on Herbert Macaulay Way')).toContainText('Ngozi B.')

  await page.goto('/u?name=ngozi')
  await expect(page.getByRole('heading', { name: 'No one by that name' })).toBeVisible()

  await page.goto('/settings/profile')
  await page.getByRole('button', { name: 'Remove cover photo' }).click()
  await page.getByRole('button', { name: 'Remove profile photo' }).click()
  await page.getByRole('button', { name: 'Save profile' }).click()
  await expect(page).toHaveURL(/\/u\?name=ngozi_b$/)
  await expect(page.getByRole('heading', { name: 'Ngozi B.' })).toBeVisible()
  await expect(page.locator('main img[src^="blob:"]')).toHaveCount(0)
})

test('profile tabs work with pointer and keyboard, and bookmarks are private', async ({ page }) => {
  await useDemo(page)
  await page.goto('/profile')
  await expect(page).toHaveURL(/\/u\?name=adaeze$/)
  await expect(page.getByText('Sample profile — not a real person')).toBeVisible()
  await page.getByRole('tab', { name: 'About' }).click()
  await expect(page).toHaveURL(/tab=about/)
  await expect(page.getByRole('term').filter({ hasText: 'Joined' })).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('tab', { name: 'Posts' })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('tab', { name: 'Posts' })).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('tab', { name: 'Bookmarks' })).toHaveAttribute('aria-selected', 'true')

  await page.goto('/u?name=chinedu')
  await expect(page.getByRole('tab')).toHaveText(['Posts', 'About'])
  await expect(page.getByRole('link', { name: 'Edit profile' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /follow/i })).toHaveCount(0)
})

test('the default location fills in new posts', async ({ page }) => {
  await signUp(page)
  await page.goto('/settings/location')
  const save = page.getByRole('button', { name: 'Save location' })
  await expect(save).toBeDisabled()
  await page.getByRole('combobox', { name: 'Default location for new posts' }).selectOption('Lekki, Lagos')
  await save.click()
  await expect(page.getByText('Location saved.')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('combobox', { name: 'Default location for new posts' })).toHaveValue('Lekki, Lagos')
  await page.goto('/create')
  await expect(page.getByRole('combobox', { name: 'Location (optional)' })).toHaveValue('Lekki, Lagos')
})

test('privacy switches change what others see', async ({ page }) => {
  await signUp(page)
  await page.goto('/settings/profile')
  await page.getByRole('combobox', { name: 'Location (optional)' }).selectOption('Surulere, Lagos')
  await page.getByRole('button', { name: 'Save profile' }).click()
  await page.waitForURL(/\/u\?name=ngozi$/)
  const path = await createPost(page)
  await page.goto('/post?id=sample-post-4')
  await page.getByRole('button', { name: /^Repost,/ }).click()
  await expect(page.getByRole('button', { name: /^Repost,/ })).toHaveAttribute('aria-pressed', 'true')

  await page.goto('/settings/privacy')
  for (const label of ['Show my location on my profile', 'Show my reposts on my profile', 'Allow comments on my posts']) {
    const toggle = page.getByRole('switch', { name: label })
    await expect(toggle).toBeChecked()
    await toggle.click()
    await expect(toggle).not.toBeChecked()
  }
  await page.reload()
  await expect(page.getByRole('switch', { name: 'Allow comments on my posts' })).not.toBeChecked()

  await signOut(page)
  await signUp(page, other)
  await page.goto('/u?name=ngozi')
  await expect(page.getByRole('article')).toHaveCount(1)
  await expect(page.getByText('You reposted')).toHaveCount(0)
  await expect(page.getByText('Free reading club on Saturday')).toHaveCount(0)
  await page.getByRole('tab', { name: 'About' }).click()
  await expect(page.getByText('Not shared')).toBeVisible()
  await page.goto(path)
  await expect(page.getByRole('textbox', { name: 'Add a comment' })).toHaveCount(0)
  await expect(page.getByText('The writer has turned comments off for this post.')).toBeVisible()
})

test('notifications arrive, open the post, can be marked read and switched off', async ({ page }) => {
  await signUp(page)
  const path = await createPost(page)
  await signOut(page)

  await signUp(page, other)
  await page.goto(path)
  await page.getByRole('button', { name: /^Like,/ }).click()
  await expect(page.getByRole('button', { name: /^Like,/ })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: /^Repost,/ }).click()
  await expect(page.getByRole('button', { name: /^Repost,/ })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('textbox', { name: 'Add a comment' }).fill('Thanks for the heads up.')
  await page.getByRole('button', { name: 'Post comment' }).click()
  await expect(page.getByRole('heading', { name: 'Comments (1)' })).toBeVisible()
  await signOut(page)

  await signIn(page, person.email, person.password)
  await page.waitForURL('**/home')
  await page.getByRole('link', { name: /Notifications.*3 new/ }).first().click()
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(3)
  await page.getByRole('link', { name: /commented on your post/ }).click()
  await expect(page).toHaveURL(`${path}#comments`)
  await expect(page.getByText('Thanks for the heads up.')).toBeVisible()

  await page.goto('/notifications')
  await page.getByRole('button', { name: 'Mark all read' }).click()
  await expect(page.getByRole('button', { name: 'Mark all read' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: /Notifications.*new/ })).toHaveCount(0)

  await page.goto('/settings/notifications')
  await page.getByRole('switch', { name: 'Likes' }).click()
  await expect(page.getByRole('switch', { name: 'Likes' })).not.toBeChecked()
  await page.goto('/notifications')
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(2)
  await expect(page.getByText('liked your post')).toHaveCount(0)
})

test('report a problem writes an email and copies the address', async ({ context, page }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await useDemo(page)
  await page.goto('/settings/report')
  await page.getByRole('button', { name: 'Write the email' }).click()
  await expect(page.getByText('Describe the problem.')).toBeVisible()
  await page.getByRole('combobox', { name: 'What is it about?' }).selectOption('A safety concern')
  await page.getByRole('textbox', { name: 'What happened?' }).fill('A post names a private person.')
  await page.getByRole('button', { name: 'Write the email' }).click()
  const again = page.getByRole('link', { name: 'Open it again' })
  await expect(again).toHaveAttribute(
    'href',
    /^mailto:jegedejedidiah@gmail\.com\?subject=RELLO(%3A|:)%20A%20safety%20concern&body=A%20post/,
  )
  await page.getByRole('button', { name: 'Copy address' }).click()
  await expect(page.getByText('Email address copied.')).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('jegedejedidiah@gmail.com')
})

test('reset erases what was added and brings the samples back', async ({ page }) => {
  await signUp(page)
  await createPost(page)
  await page.goto('/settings')
  await page.getByRole('button', { name: 'Reset this preview' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
  await page.getByRole('button', { name: 'Reset this preview' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Erase and reset' }).click()
  await page.waitForURL('**/home')
  await expect(page.getByText('The sample data is back.')).toBeVisible()
  await expect(page.getByRole('article')).toHaveCount(10)
  await signIn(page, person.email, person.password)
  await expect(page.getByText('Email or password is incorrect.')).toBeVisible()
})
