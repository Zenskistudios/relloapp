const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

const dayMonth = new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'short' })
const dayMonthYear = new Intl.DateTimeFormat('en-NG', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})
const monthYear = new Intl.DateTimeFormat('en-NG', { month: 'long', year: 'numeric' })
const full = new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium', timeStyle: 'short' })

/** "just now", "12 min ago", "3h ago", "2d ago", then the date. */
export function timeAgo(iso: string, now = Date.now()): string {
  const then = new Date(iso)
  const diff = now - then.getTime()
  if (diff < MINUTE) return 'just now'
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)} min ago`
  if (diff < DAY) return `${Math.floor(diff / HOUR)}h ago`
  if (diff < 7 * DAY) return `${Math.floor(diff / DAY)}d ago`
  return then.getFullYear() === new Date(now).getFullYear()
    ? dayMonth.format(then)
    : dayMonthYear.format(then)
}

/** The short form used under story circles: "now", "5m", "3h". */
export function shortAge(iso: string, now = Date.now()): string {
  const diff = Math.max(0, now - new Date(iso).getTime())
  if (diff < MINUTE) return 'now'
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)}m`
  if (diff < DAY) return `${Math.floor(diff / HOUR)}h`
  return `${Math.floor(diff / DAY)}d`
}

/** "Expires in 21h" for a story. */
export function expiresIn(iso: string, now = Date.now()): string {
  const left = new Date(iso).getTime() - now
  if (left <= 0) return 'Expired'
  if (left < HOUR) return `Expires in ${Math.max(1, Math.ceil(left / MINUTE))} min`
  return `Expires in ${Math.floor(left / HOUR)}h`
}

export const isExpired = (expiresAt: string, now = Date.now()) =>
  new Date(expiresAt).getTime() <= now

export const formatDateTime = (iso: string) => full.format(new Date(iso))
export const formatMonthYear = (iso: string) => monthYear.format(new Date(iso))
