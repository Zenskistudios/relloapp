import { CircleAlert, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { messageFor } from '@/data/errors'
import { Button } from './Button'

export function Loading({ label = 'Loading', rows = 3 }: { label?: string; rows?: number }) {
  return (
    <div role="status" className="space-y-4">
      <span className="sr-only">{label}…</span>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="card space-y-3 p-4 sm:p-5" aria-hidden="true">
          <div className="flex items-center gap-3">
            <div className="skeleton size-11 rounded-full" />
            <div className="space-y-2">
              <div className="skeleton h-3 w-32 rounded-full" />
              <div className="skeleton h-3 w-20 rounded-full" />
            </div>
          </div>
          <div className="skeleton h-4 w-3/4 rounded-full" />
          <div className="skeleton h-3 w-full rounded-full" />
          {index === 0 && <div className="skeleton aspect-[16/10] w-full rounded-2xl" />}
        </div>
      ))}
    </div>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  children,
  action,
}: {
  icon: LucideIcon
  title: string
  children?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center rounded-card border border-dashed border-ink/25 px-6 py-10 text-center">
      <span className="mb-3 flex size-14 items-center justify-center rounded-full bg-lavender-soft">
        <Icon className="size-7" aria-hidden="true" />
      </span>
      <h2 className="text-lg font-bold">{title}</h2>
      {children && <p className="mt-1 max-w-sm text-sm text-muted">{children}</p>}
      {action && <div className="mt-4 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  )
}

export function ErrorState({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <div role="alert">
      <EmptyState
        icon={CircleAlert}
        title="This did not load"
        action={<Button onClick={retry}>Try again</Button>}
      >
        {messageFor(error)}
      </EmptyState>
    </div>
  )
}

export function Notice({
  tone = 'info',
  children,
}: {
  tone?: 'info' | 'error' | 'success'
  children: ReactNode
}) {
  const tones = {
    info: 'bg-butter/45 border-butter',
    error: 'bg-coral/35 border-coral',
    success: 'bg-leaf/60 border-leaf',
  }
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-xl border-[1.5px] px-3.5 py-3 text-sm ${tones[tone]}`}
    >
      {children}
    </div>
  )
}
