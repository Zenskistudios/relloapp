'use client'

import { Loader2, Pause, Play, Radio, X } from 'lucide-react'
import Link from 'next/link'
import { IconButton } from '@/components/ui/Button'
import { useRadio } from './RadioProvider'

/** A small player above the menu while a station is on, so it can be paused anywhere. */
export function RadioBar() {
  const { station, status, toggle, stop } = useRadio()
  if (!station) return null
  const on = status === 'playing' || status === 'loading'
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 px-3 lg:right-4 lg:bottom-4 lg:left-auto lg:w-96 lg:px-0">
      <section
        aria-label="Radio player"
        className="pointer-events-auto mx-auto flex max-w-xl items-center gap-1 rounded-2xl border border-line bg-surface py-1.5 pr-1.5 pl-3 shadow-pop animate-rise"
      >
        <Link href="/radio" className="flex min-w-0 flex-1 items-center gap-3 py-1">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-lavender">
            <Radio className="size-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold">{station.name}</span>
            <span className="block truncate text-xs text-muted" role="status">
              {status === 'loading' && 'Connecting…'}
              {status === 'playing' && 'Live'}
              {status === 'paused' && 'Paused'}
              {status === 'error' && 'Not playing. Tap to pick another'}
            </span>
          </span>
        </Link>
        <IconButton label={on ? 'Pause radio' : 'Play radio'} onClick={toggle}>
          {status === 'loading' ? (
            <Loader2 className="size-5 animate-spin" />
          ) : on ? (
            <Pause className="size-5" />
          ) : (
            <Play className="size-5" />
          )}
        </IconButton>
        <IconButton label="Turn the radio off" onClick={stop}>
          <X className="size-5" />
        </IconButton>
      </section>
    </div>
  )
}
