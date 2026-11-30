/** Remembers where to go after a sign-in that leaves the site and comes back. */
import { safeNext } from './navigation'

const KEY = 'rello:return-to'

export function rememberReturnTo(next: string) {
  try {
    sessionStorage.setItem(KEY, safeNext(next))
  } catch {
    // Without storage the person lands on the home feed instead.
  }
}

export function readReturnTo(): string {
  try {
    return safeNext(sessionStorage.getItem(KEY))
  } catch {
    return safeNext(null)
  }
}
