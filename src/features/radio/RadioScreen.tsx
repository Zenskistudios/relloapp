'use client'

import { Loader2, Pause, Play, Radio, RadioTower } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Loading, Notice, EmptyState, ErrorState } from '@/components/ui/States'
import { cn } from '@/lib/cn'
import { fold } from '@/lib/search'
import { useRadio } from './RadioProvider'
import { fetchStations, type Station } from './stations'

/** Kept for the visit, so coming back to this page does not ask the directory again. */
let remembered: Station[] | null = null

function useStations() {
  const [state, setState] = useState<{ stations: Station[] | null; error: Error | null }>({
    stations: remembered,
    error: null,
  })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (remembered) return
    const controller = new AbortController()
    fetchStations(fetch, controller.signal).then(
      (stations) => {
        remembered = stations
        setState({ stations, error: null })
      },
      (error: unknown) => {
        if (controller.signal.aborted) return
        setState({ stations: null, error: error instanceof Error ? error : new Error(String(error)) })
      },
    )
    return () => controller.abort()
  }, [attempt])

  return {
    ...state,
    retry: () => {
      setState({ stations: null, error: null })
      setAttempt((n) => n + 1)
    },
  }
}

function StationRow({ station }: { station: Station }) {
  const radio = useRadio()
  const current = radio.station?.id === station.id
  const on = current && (radio.status === 'playing' || radio.status === 'loading')
  const detail = [station.city, ...station.tags].filter(Boolean).join(' • ')
  return (
    <li>
      <button
        type="button"
        onClick={() => (current ? radio.toggle() : radio.play(station))}
        aria-label={`${on ? 'Pause' : 'Play'} ${station.name}`}
        className={cn(
          'flex min-h-16 w-full items-center gap-3 px-3.5 py-2 text-left transition hover:bg-ink/5',
          current && 'bg-lavender-soft',
        )}
      >
        <span
          className={cn(
            'grid size-11 shrink-0 place-items-center rounded-full',
            current ? 'bg-violet text-white' : 'bg-ink/10',
          )}
        >
          {current && radio.status === 'loading' ? (
            <Loader2 className="size-5 animate-spin" aria-hidden="true" />
          ) : on ? (
            <Pause className="size-5" aria-hidden="true" />
          ) : (
            <Play className="size-5" aria-hidden="true" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{station.name}</span>
          <span className="block truncate text-sm text-muted">
            {current && radio.status === 'error'
              ? 'Not playing right now. Try another station.'
              : current && radio.status === 'playing'
                ? 'Live now'
                : detail || 'Live radio'}
          </span>
        </span>
      </button>
    </li>
  )
}

export function RadioScreen() {
  const { stations, error, retry } = useStations()
  const [query, setQuery] = useState('')
  const shown = useMemo(() => {
    const text = fold(query.trim())
    if (!stations) return []
    return text
      ? stations.filter((s) => fold(`${s.name} ${s.city ?? ''} ${s.tags.join(' ')}`).includes(text))
      : stations
  }, [stations, query])

  return (
    <>
      <PageHeader title="Live radio" subtitle="Nigerian stations, playing while you browse" />
      <Notice tone="info">
        Radio uses mobile data. Use Wi-Fi if you can. Stations are run by other people and may go
        off air.
      </Notice>

      <div className="mt-3">
        <label htmlFor="station-search" className="sr-only">
          Find a station
        </label>
        <input
          id="station-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Find a station, such as news or Lagos"
          className="min-h-12 w-full rounded-xl border border-line bg-field px-4 outline-none focus:border-violet"
        />
      </div>

      <div className="mt-4 pb-4">
        {error && <ErrorState error={error} retry={retry} />}
        {!stations && !error && <Loading label="Finding stations" rows={2} />}
        {stations && stations.length === 0 && (
          <EmptyState icon={RadioTower} title="No stations found">
            The station list is empty right now. Please try again later.
          </EmptyState>
        )}
        {stations && stations.length > 0 && shown.length === 0 && (
          <EmptyState icon={Radio} title="No match">
            Try a different word, or clear the search.
          </EmptyState>
        )}
        {shown.length > 0 && (
          <ul className="card divide-y divide-line overflow-hidden">
            {shown.map((station) => (
              <StationRow key={station.id} station={station} />
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
