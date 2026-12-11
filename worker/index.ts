// Runs in front of the built site. It only touches the post page: it looks the post
// up and adds the headline and photo to the page's <head>, so link previews are
// specific. If anything goes wrong it serves the page exactly as built.
import { applyPreview, buildPreview, isPostId, type PostForPreview } from './preview'

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> }
  SUPABASE_URL: string
  SUPABASE_PUBLISHABLE_KEY: string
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
