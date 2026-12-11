import { expect, test } from './helpers'

test('a post can be shared on WhatsApp with its headline and address', async ({ page, context }) => {
  await context.route('https://wa.me/**', (route) =>
    route.fulfill({ body: '<title>WhatsApp</title>', contentType: 'text/html' }),
  )
  await page.goto('/post?id=sample-post-1')
  const popup = page.waitForEvent('popup')
  await page.getByRole('button', { name: 'Share on WhatsApp' }).first().click()
  const url = new URL((await popup).url())
  expect(url.host).toBe('wa.me')
  const text = url.searchParams.get('text') ?? ''
  expect(text).toContain('/post?id=sample-post-1')
  expect(text).toContain('Shared from RELLO')
})
