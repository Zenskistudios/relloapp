import Link from 'next/link'
import { cn } from '@/lib/cn'

export function Wordmark({ href, className }: { href?: string; className?: string }) {
  const mark = (
    <span className={cn('font-display text-2xl leading-none font-bold tracking-tight', className)}>
      RELLO<span aria-hidden="true">.</span>
    </span>
  )
  if (!href) return mark
  return (
    <Link href={href} className="inline-flex min-h-11 items-center" aria-label="RELLO home">
      {mark}
    </Link>
  )
}
