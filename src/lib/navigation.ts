/** Only paths inside RELLO may be used as a place to return to. */
export function safeNext(next: string | null | undefined, fallback = '/home'): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || /[\\\u0000-\u001f]/.test(next)) {
    return fallback
  }
  return next
}

export const signInHref = (next: string) => `/signin?next=${encodeURIComponent(safeNext(next))}`
export const signUpHref = (next: string) => `/signup?next=${encodeURIComponent(safeNext(next))}`

// The site is served as plain files, so what a page is about goes after the "?".
export const profileHref = (username: string) => `/u?name=${encodeURIComponent(username)}`
export const postHref = (id: string) => `/post?id=${encodeURIComponent(id)}`
export const editPostHref = (id: string) => `/post/edit?id=${encodeURIComponent(id)}`
export const storyHref = (userId: string) => `/stories/view?user=${encodeURIComponent(userId)}`

/** Where a link shared from the earlier version of RELLO should lead now. */
export function oldAddress(pathname: string): string | null {
  const [, area, value, ...more] = pathname.replace(/\/+$/, '').split('/')
  if (more.length > 0) return null
  if (area === 'login' && !value) return '/signin'
  if (!value || !/^[\w-]+$/.test(value)) return null
  if (area === 'post') return postHref(value)
  if (area === 'profile') return profileHref(value)
  return null
}
