import Link from 'next/link'
import { cn } from '@/lib/cn'
import { LOGO_PATH, LOGO_VIEW_BOX } from './logo'

/** The RELLO logo. Pass a height class to change its size. */
export function Wordmark({ href, className = 'h-8' }: { href?: string; className?: string }) {
  const mark = (
    <svg
      viewBox={LOGO_VIEW_BOX}
      className={cn('block w-auto shrink-0 fill-black', className)}
      {...(href ? { 'aria-hidden': true } : { role: 'img', 'aria-label': 'RELLO' })}
    >
      <path d={LOGO_PATH} fillRule="evenodd" />
    </svg>
  )
  if (!href) return mark
  return (
    <Link href={href} className="inline-flex min-h-11 items-center" aria-label="RELLO home">
      {mark}
    </Link>
  )
}
