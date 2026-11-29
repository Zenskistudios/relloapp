/** Only paths inside RELLO may be used as a place to return to. */
export function safeNext(next: string | null | undefined, fallback = '/home'): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || /[\\\u0000-\u001f]/.test(next)) {
    return fallback
  }
  return next
}

export const signInHref = (next: string) => `/signin?next=${encodeURIComponent(safeNext(next))}`
export const signUpHref = (next: string) => `/signup?next=${encodeURIComponent(safeNext(next))}`

export const profileHref = (username: string) => `/u/${encodeURIComponent(username)}`
export const postHref = (id: string) => `/post/${encodeURIComponent(id)}`
