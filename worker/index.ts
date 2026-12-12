// Runs in front of the built site. It only touches the post page: it looks the post
// up and adds the headline and photo to the page's <head>, so link previews are
// specific. If anything goes wrong it serves the page exactly as built.
import { sendPush, type Subscription } from './webpush'
import { applyPreview, buildPreview, isPostId, type PostForPreview } from './preview'

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> }
  SUPABASE_URL: string
  SUPABASE_PUBLISHABLE_KEY: string
  VAPID_PUBLIC_KEY: string
  VAPID_SUBJECT: string
  /** Secrets: set in the Cloudflare dashboard, never in the code. */
  VAPID_PRIVATE_KEY?: string
  PUSH_SECRET?: string
}

const sameText = async (a: string, b: string) => {
  const [x, y] = await Promise.all(
    [a, b].map(async (t) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))),
  )
  return x!.every((byte, i) => byte === y![i])
}

interface PushJob {
  post: { id: string; title: string; body: string }
  subscriptions: Subscription[]
}

/** The database calls this when a new post is published near people who asked for alerts. */
async function notify(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') return new Response('Not found', { status: 404 })
  if (!env.PUSH_SECRET || !env.VAPID_PRIVATE_KEY) return new Response('Alerts are not set up', { status: 503 })
  const given = (request.headers.get('authorization') ?? '').replace(/^Bearer /, '')
  if (!(await sameText(given, env.PUSH_SECRET))) return new Response('Not allowed', { status: 401 })

  const job = (await request.json().catch(() => null)) as PushJob | null
  if (!job?.post?.id || !Array.isArray(job.subscriptions)) return new Response('Bad request', { status: 400 })

  const keys = { publicKey: env.VAPID_PUBLIC_KEY, privateKey: env.VAPID_PRIVATE_KEY, subject: env.VAPID_SUBJECT }
  const message = {
    title: String(job.post.title).slice(0, 90),
    body: String(job.post.body).slice(0, 140),
    url: `/post?id=${encodeURIComponent(job.post.id)}`,
  }
  const results = await Promise.all(job.subscriptions.slice(0, 200).map((s) => sendPush(s, message, keys)))
  const count = (kind: string) => results.filter((r) => r === kind).length
  return Response.json({ sent: count('sent'), gone: count('gone'), failed: count('failed') })
}

const LOOKUP_MS = 2500

async function lookUp(env: Env, id: string): Promise<PostForPreview | null> {
  const stop = new AbortController()
  const timer = setTimeout(() => stop.abort(), LOOKUP_MS)
  try {
    const response = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/app_post`, {
      method: 'POST',
      headers: {
        apikey: env.SUPABASE_PUBLISHABLE_KEY,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ p_id: id }),
      signal: stop.signal,
    })
    if (!response.ok) return null
    const post = (await response.json()) as PostForPreview | null
    return post && typeof post.body === 'string' ? post : null
  } finally {
    clearTimeout(timer)
  }
}

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const plain = () => env.ASSETS.fetch(request)
    try {
      const url = new URL(request.url)
      if (url.pathname === '/push/notify') return await notify(request, env)
      const id = url.searchParams.get('id')
      if (request.method !== 'GET' || !isPostId(id)) return await plain()

      const [page, post] = await Promise.all([plain(), lookUp(env, id).catch(() => null)])
      const isPage = page.status === 200 && (page.headers.get('content-type') ?? '').includes('text/html')
      if (!post || !isPage) return page

      const html = applyPreview(
        await page.text(),
        buildPreview(post, { supabaseUrl: env.SUPABASE_URL, origin: url.origin, id }),
      )
      const headers = new Headers(page.headers)
      headers.delete('content-length')
      headers.delete('etag')
      headers.set('cache-control', 'public, max-age=0, s-maxage=60')
      return new Response(html, { status: 200, headers })
    } catch {
      return plain()
    }
  },
}

export default worker
