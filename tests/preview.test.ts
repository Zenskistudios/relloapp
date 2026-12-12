import { describe, expect, it, vi } from 'vitest'
import worker from '../worker'
import { applyPreview, buildPreview, escapeHtml, isPostId, photoUrl } from '../worker/preview'

const SUPABASE = 'https://abc.supabase.co'
const ID = '123e4567-e89b-42d3-a456-426614174000'
const options = { supabaseUrl: SUPABASE, origin: 'https://rello.test', id: ID }

describe('photoUrl', () => {
  it('turns a stored photo into its public address', () => {
    expect(photoUrl({ kind: 'image', src: 'media:media/u1/a b.jpg' }, SUPABASE)).toBe(
      `${SUPABASE}/storage/v1/object/public/media/u1/a%20b.jpg`,
    )
  })
  it('keeps https photos and skips videos and unknown forms', () => {
    expect(photoUrl({ kind: 'image', src: 'https://x.test/a.jpg' }, SUPABASE)).toBe('https://x.test/a.jpg')
    expect(photoUrl({ kind: 'video', src: 'media:media/a.mp4' }, SUPABASE)).toBeNull()
    expect(photoUrl({ kind: 'image', src: 'file:///etc' }, SUPABASE)).toBeNull()
    expect(photoUrl(null, SUPABASE)).toBeNull()
  })
})

describe('buildPreview', () => {
  it('uses the headline, the body and the photo', () => {
    const p = buildPreview(
      { headline: 'Flood on Ozumba', body: 'Water is rising fast.', media: { kind: 'image', src: 'media:media/a.jpg' } },
      options,
    )
    expect(p.title).toBe('Flood on Ozumba — RELLO')
    expect(p.description).toBe('Water is rising fast.')
    expect(p.image).toContain('/object/public/media/a.jpg')
    expect(p.url).toBe(`https://rello.test/post?id=${ID}`)
  })
  it('falls back to the body and the default picture', () => {
    const p = buildPreview({ headline: '', body: 'Traffic at Third Mainland', media: null }, options)
    expect(p.title).toBe('Traffic at Third Mainland — RELLO')
    expect(p.image).toBe('https://rello.test/og.png')
  })
  it('shortens very long text', () => {
    const p = buildPreview({ headline: 'H', body: 'x'.repeat(500), media: null }, options)
    expect(p.description.length).toBeLessThanOrEqual(200)
  })
})

describe('applyPreview', () => {
  const html =
    '<html><head><title>RELLO</title><meta name="description" content="old"><meta property="og:title" content="old"></head><body></body></html>'
  it('replaces old tags once and escapes the text', () => {
    const out = applyPreview(html, {
      title: 'A "quoted" <b> — RELLO',
      description: 'd',
      image: 'https://i.test/a.jpg',
      url: 'https://rello.test/post?id=1',
    })
    expect(out).toContain('<title>A &quot;quoted&quot; &lt;b&gt; — RELLO</title>')
    expect(out.match(/og:title/g)).toHaveLength(1)
    expect(out.match(/name="description"/g)).toHaveLength(1)
    expect(out).toContain('property="og:image" content="https://i.test/a.jpg"')
    expect(out).toContain('twitter:card" content="summary_large_image"')
    expect(out).not.toContain('content="old"')
  })
})

describe('isPostId / escapeHtml', () => {
  it('accepts only ids', () => {
    expect(isPostId(ID)).toBe(true)
    expect(isPostId('abc')).toBe(false)
    expect(isPostId(null)).toBe(false)
  })
  it('escapes', () => expect(escapeHtml(`<&'">`)).toBe('&lt;&amp;&#39;&quot;&gt;'))
})

describe('worker', () => {
  const page = () =>
    new Response('<html><head><title>RELLO</title></head></html>', {
      headers: { 'content-type': 'text/html' },
    })
  const env = (assets: () => Response) => ({
    ASSETS: { fetch: async () => assets() },
    SUPABASE_URL: SUPABASE,
    SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_x',
    VAPID_PUBLIC_KEY: 'k',
    VAPID_SUBJECT: 'https://rello.test',
  })
  const ask = (e: ReturnType<typeof env>, query = `?id=${ID}`) =>
    worker.fetch(new Request(`https://rello.test/post${query}`), e)

  it('adds the preview when the post is found', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ headline: 'Big news', body: 'Details here', media: null })),
    )
    const text = await (await ask(env(page))).text()
    expect(text).toContain('<title>Big news — RELLO</title>')
    vi.unstubAllGlobals()
  })
  it('serves the plain page when the lookup fails or the post is missing', async () => {
    for (const lookup of [
      async () => Promise.reject(new Error('down')),
      async () => new Response('', { status: 500 }),
      async () => Response.json(null),
    ]) {
      vi.stubGlobal('fetch', vi.fn(lookup))
      expect(await (await ask(env(page))).text()).toContain('<title>RELLO</title>')
    }
    vi.unstubAllGlobals()
  })
  it('does not look anything up without a valid id', async () => {
    const spy = vi.fn()
    vi.stubGlobal('fetch', spy)
    await ask(env(page), '?id=nope')
    await ask(env(page), '')
    expect(spy).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  })
  it('passes redirects and errors through untouched', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ headline: 'h', body: 'b', media: null })))
    const res = await ask(env(() => new Response(null, { status: 308, headers: { location: '/post/' } })))
    expect(res.status).toBe(308)
    vi.unstubAllGlobals()
  })
})

describe('worker /push/notify', () => {
  const base = {
    ASSETS: { fetch: async () => new Response('x') },
    SUPABASE_URL: SUPABASE,
    SUPABASE_PUBLISHABLE_KEY: 'k',
    VAPID_PUBLIC_KEY: 'k',
    VAPID_SUBJECT: 'https://rello.test',
  }
  const post = (env: object, auth?: string, body: unknown = {}) =>
    worker.fetch(
      new Request('https://rello.test/push/notify', {
        method: 'POST',
        headers: auth ? { authorization: `Bearer ${auth}` } : {},
        body: JSON.stringify(body),
      }),
      env as never,
    )

  it('is off until both secrets are set', async () => {
    expect((await post(base, 'x')).status).toBe(503)
  })
  it('rejects a wrong or missing secret', async () => {
    const env = { ...base, PUSH_SECRET: 's3cret', VAPID_PRIVATE_KEY: 'd' }
    expect((await post(env)).status).toBe(401)
    expect((await post(env, 'nope')).status).toBe(401)
  })
  it('rejects a malformed request after the secret is accepted', async () => {
    const env = { ...base, PUSH_SECRET: 's3cret', VAPID_PRIVATE_KEY: 'd' }
    expect((await post(env, 's3cret', { nothing: true })).status).toBe(400)
  })
  it('does not answer GET', async () => {
    const env = { ...base, PUSH_SECRET: 's3cret', VAPID_PRIVATE_KEY: 'd' }
    const res = await worker.fetch(new Request('https://rello.test/push/notify'), env as never)
    expect(res.status).toBe(404)
  })
})
