// Builds the headline-and-photo preview that WhatsApp, X and friends show when a
// post link is shared. Pure functions only, so they are easy to test.

export interface PostForPreview {
  headline: string
  body: string
  media: { kind: string; src: string } | null
}

const MAX_DESCRIPTION = 200
const MAX_TITLE = 90

const clip = (text: string, max: number) => {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length <= max ? flat : `${flat.slice(0, max - 1).trimEnd()}…`
}

export const escapeHtml = (text: string) =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

/** The public web address of a photo, or null when it is not a photo. */
export function photoUrl(media: PostForPreview['media'], supabaseUrl: string): string | null {
  if (!media || media.kind !== 'image') return null
  if (media.src.startsWith('https://')) return media.src
  if (!media.src.startsWith('media:')) return null
  const file = media.src.slice('media:'.length)
  const slash = file.indexOf('/')
  if (slash < 1) return null
  const path = file
    .slice(slash + 1)
    .split('/')
    .map(encodeURIComponent)
    .join('/')
  return `${supabaseUrl.replace(/\/$/, '')}/storage/v1/object/public/${file.slice(0, slash)}/${path}`
}

export interface Preview {
  title: string
  description: string
  image: string
  url: string
}

export function buildPreview(
  post: PostForPreview,
  options: { supabaseUrl: string; origin: string; id: string },
): Preview {
  const text = post.body.replace(/\s+/g, ' ').trim()
  const title = clip(post.headline.trim() || text || 'A post on RELLO', MAX_TITLE)
  const description = post.headline.trim()
    ? clip(text, MAX_DESCRIPTION)
    : 'Read this on RELLO, your community noticeboard.'
  return {
    title: `${title} — RELLO`,
    description: description || 'Read this on RELLO, your community noticeboard.',
    image: photoUrl(post.media, options.supabaseUrl) ?? `${options.origin}/og.png`,
    url: `${options.origin}/post?id=${encodeURIComponent(options.id)}`,
  }
}

/** Puts the preview into the page's <head>, replacing what is already there. */
export function applyPreview(html: string, preview: Preview): string {
  const tags = [
    ['property', 'og:title', preview.title],
    ['property', 'og:description', preview.description],
    ['property', 'og:image', preview.image],
    ['property', 'og:url', preview.url],
    ['property', 'og:type', 'article'],
    ['property', 'og:site_name', 'RELLO'],
    ['name', 'twitter:card', 'summary_large_image'],
    ['name', 'twitter:title', preview.title],
    ['name', 'twitter:description', preview.description],
    ['name', 'twitter:image', preview.image],
    ['name', 'description', preview.description],
  ] as const

  const taken = new Set(tags.map(([, key]) => key))
  // Remove any tag the page already carries for the same name, so there is one of each.
  let page = html.replace(/<meta\b[^>]*>/gi, (tag) => {
    const match = /(?:property|name)="([^"]+)"/i.exec(tag)
    return match && taken.has(match[1] as never) ? '' : tag
  })
  const title = `<title>${escapeHtml(preview.title)}</title>`
  page = /<title>[\s\S]*?<\/title>/i.test(page)
    ? page.replace(/<title>[\s\S]*?<\/title>/i, title)
    : page.replace(/<head[^>]*>/i, (head) => `${head}${title}`)
  const meta = tags
    .map(([attr, key, value]) => `<meta ${attr}="${key}" content="${escapeHtml(value)}">`)
    .join('')
  return page.replace(/<\/head>/i, `${meta}</head>`)
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const isPostId = (id: string | null): id is string => id !== null && UUID.test(id)
