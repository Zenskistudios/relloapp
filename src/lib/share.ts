import type { PostView } from '@/data/types'
import { postHref } from '@/lib/navigation'

/** The words that go with a shared post: its headline, or the start of what was written. */
export function shareTitle(post: Pick<PostView, 'headline' | 'body'>): string {
  const headline = post.headline.trim()
  if (headline) return headline
  const body = post.body.trim().replace(/\s+/g, ' ')
  return body.length > 90 ? `${body.slice(0, 87)}…` : body
}

/** A link that opens WhatsApp with the post ready to send. No account or key is needed. */
export function whatsappUrl(origin: string, post: Pick<PostView, 'id' | 'headline' | 'body'>): string {
  const message = `${shareTitle(post)}\n${origin}${postHref(post.id)}\n\nShared from RELLO`
  return `https://wa.me/?text=${encodeURIComponent(message)}`
}
