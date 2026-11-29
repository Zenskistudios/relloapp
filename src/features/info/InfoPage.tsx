import Link from 'next/link'
import type { ReactNode } from 'react'
import { BackButton } from '@/components/layout/history'
import { Wordmark } from '@/components/ui/Wordmark'
import { POLICIES_UPDATED } from '@/lib/operator'

export function InfoPage({
  title,
  dated = false,
  children,
}: {
  title: string
  dated?: boolean
  children: ReactNode
}) {
  return (
    <div className="mx-auto max-w-2xl px-4 pb-16">
      <header className="flex items-center justify-between py-3">
        <BackButton fallback="/" className="-ml-2.5" />
        <Wordmark href="/" />
        <span className="size-11" aria-hidden="true" />
      </header>
      <main>
        <h1 className="text-3xl font-bold">{title}</h1>
        {dated && <p className="mt-1 text-sm text-muted">Last updated {POLICIES_UPDATED}</p>}
        <div className="mt-5 space-y-3 leading-relaxed [&_a]:font-semibold [&_a]:underline [&_h2]:pt-4 [&_h2]:text-xl [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc">
          {children}
        </div>
      </main>
      <nav aria-label="About RELLO" className="mt-10 flex gap-5 border-t border-line pt-3 text-sm">
        <Link href="/privacy" className="py-2 underline">
          Privacy
        </Link>
        <Link href="/terms" className="py-2 underline">
          Terms
        </Link>
        <Link href="/contact" className="py-2 underline">
          Contact
        </Link>
      </nav>
    </div>
  )
}
