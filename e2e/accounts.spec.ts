import { expect, person, signIn, signUp, test, useDemo } from './helpers'

test('sign-up explains every problem and moves to the first', async ({ page }) => {
  await page.goto('/signup')
  await page.getByRole('button', { name: 'Create account' }).click()
  for (const message of [
    'Enter your display name.',
    'Choose a username.',
    'Enter your email address.',
    'Choose a password.',
    'Type your password again.',
  ]) {
    await expect(page.getByText(message)).toBeVisible()
  }
  await expect(page.getByRole('textbox', { name: 'Display name' })).toBeFocused()

  await page.getByRole('textbox', { name: 'Username' }).fill('no spaces!')
  await page.getByRole('textbox', { name: 'Email address' }).fill('wrong')
  await page.getByLabel('Password', { exact: true }).fill('lagos2026')
  await page.getByLabel('Confirm password', { exact: true }).fill('lagos2027')
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByText('Use only letters, numbers and underscores.')).toBeVisible()
  await expect(page.getByText('Enter a valid email address')).toBeVisible()
  await expect(page.getByText('The passwords do not match.')).toBeVisible()
})

test('password can be shown and hidden', async ({ page }) => {
  await page.goto('/signup')
  const field = page.getByLabel('Password', { exact: true })
  await expect(field).toHaveAttribute('type', 'password')
  await page.getByRole('button', { name: 'Show password', exact: true }).click()
  await expect(field).toHaveAttribute('type', 'text')
  await page.getByRole('button', { name: 'Hide password', exact: true }).click()
  await expect(field).toHaveAttribute('type', 'password')
})

test('sign up, stay signed in, sign out and sign back in', async ({ page }) => {
  await signUp(page)
  await page.reload()
  await page.goto('/profile')
  await expect(page.getByRole('heading', { name: person.displayName })).toBeVisible()
  await expect(page).toHaveURL(/\/u\?name=ngozi$/)

  await page.goto('/settings')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.waitForURL((url) => url.pathname === '/')
  await page.goto('/settings')
  await expect(page.getByRole('heading', { name: 'Sign in to change your settings' })).toBeVisible()

  await signIn(page, person.email, 'wrong-pass1')
  await expect(page.getByText('Email or password is incorrect.')).toBeVisible()
  await page.getByLabel('Password', { exact: true }).fill(person.password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await page.waitForURL('**/home')
})

test('a taken username or email is refused on the right field', async ({ page }) => {
  await page.goto('/signup')
  await page.getByRole('textbox', { name: 'Display name' }).fill('Someone')
  await page.getByRole('textbox', { name: 'Username' }).fill('adaeze')
  await page.getByRole('textbox', { name: 'Email address' }).fill('a@example.com')
  await page.getByLabel('Password', { exact: true }).fill('lagos2026')
  await page.getByLabel('Confirm password', { exact: true }).fill('lagos2026')
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByText('That username is taken.')).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Username' })).toBeFocused()
})

test('Google sign-in says honestly that it is not available', async ({ page }) => {
  await page.goto('/signin')
  await page.getByRole('button', { name: 'Continue with Google' }).click()
  await expect(page.getByText('Google sign-in is not available in this preview.')).toBeVisible()
  await expect(page).toHaveURL(/signin/)
})

test('a visitor who taps like signs in and comes back', async ({ page }) => {
  await page.goto('/post?id=sample-post-2')
  await page.getByRole('button', { name: /^Like,/ }).click()
  await expect(page).toHaveURL(/\/signin\?next=%2Fpost%3Fid%3Dsample-post-2/)
  await page.getByRole('button', { name: 'Try the demo account' }).click()
  await expect(page).toHaveURL(/\/post\?id=sample-post-2$/)
})

test('the return address cannot lead to another website', async ({ page }) => {
  for (const next of ['//example.com', 'https://example.com', '/\\example.com']) {
    await page.goto(`/signin?next=${encodeURIComponent(next)}`)
    await page.getByRole('button', { name: 'Try the demo account' }).click()
    await expect(page).toHaveURL(/localhost:\d+\/home$/)
    await page.evaluate(() => localStorage.clear())
  }
})

for (const path of ['/create', '/bookmarks', '/notifications', '/settings', '/profile', '/stories/new', '/settings/password']) {
  test(`${path} asks a visitor to sign in`, async ({ page }) => {
    await page.goto(path)
    await expect(page.getByRole('heading', { name: /^Sign in to / })).toBeVisible()
  })
}

test('change password, then only the new one works', async ({ page }) => {
  await signUp(page)
  await page.goto('/settings/password')
  await page.getByRole('button', { name: 'Change password' }).click()
  await expect(page.getByText('Enter your current password.')).toBeVisible()

  await page.getByLabel('Current password', { exact: true }).fill('not-right1')
  await page.getByLabel('New password', { exact: true }).fill('abuja2027')
  await page.getByLabel('Confirm new password', { exact: true }).fill('abuja2027')
  await page.getByRole('button', { name: 'Change password' }).click()
  await expect(page.getByText('Your current password is incorrect.')).toBeVisible()

  await page.getByLabel('Current password', { exact: true }).fill(person.password)
  await page.getByRole('button', { name: 'Change password' }).click()
  await expect(page.getByText('Password changed.')).toBeVisible()

  await page.getByRole('button', { name: 'Sign out' }).click()
  await signIn(page, person.email, person.password)
  await expect(page.getByText('Email or password is incorrect.')).toBeVisible()
  await signIn(page, person.email, 'abuja2027')
  await page.waitForURL('**/home')
})

test('the demo account cannot be changed or deleted', async ({ page }) => {
  await useDemo(page)
  await page.goto('/settings/password')
  await expect(page.getByText('The shared demo account has no password.')).toBeVisible()
  await page.goto('/settings/privacy')
  await expect(page.getByText('The shared demo account cannot be deleted.')).toBeVisible()
})

test('delete an account', async ({ page }) => {
  await signUp(page)
  await page.goto('/settings/privacy')
  await page.getByRole('button', { name: 'Delete my account' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Your password', { exact: true }).fill('wrong-pass1')
  await dialog.getByRole('button', { name: 'Delete my account' }).click()
  await expect(dialog.getByText('That password is incorrect.')).toBeVisible()
  await dialog.getByLabel('Your password', { exact: true }).fill(person.password)
  await dialog.getByRole('button', { name: 'Delete my account' }).click()
  await page.waitForURL('**/home')
  await page.goto('/u?name=ngozi')
  await expect(page.getByRole('heading', { name: 'No one by that name' })).toBeVisible()
})
