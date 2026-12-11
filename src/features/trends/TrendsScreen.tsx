'use client'

import { Activity, ArrowDown, ArrowUp, Flame, MapPin, Minus } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { CategoryPill } from '@/components/ui/Category'
import { LocationSelect } from '@/components/ui/Field'
import { EmptyState, ErrorState, Loading, Notice } from '@/components/ui/States'
import { categoryOf } from '@/lib/categories'
import { cn } from '@/lib/cn'
import { postHref } from '@/lib/navigation'
import { timeAgo } from '@/lib/time'
import { analyse, type CategoryTrend } from '@/lib/trends'
import { useLivePosts } from './useLivePosts'

function Change({ trend }: { trend: CategoryTrend }) {
  const diff = trend.last24 - trend.before
  if (trend.last24 === 0) return <span className="text-muted">Quiet</span>
  if (trend.before === 0) return <span className="font-semibold text-link">New today</span>
  const Icon = diff > 0 ? ArrowUp : diff < 0 ? ArrowDown : Minus
  return (
    <span className="inline-flex items-center gap-0.5 text-muted">
      <Icon className="size-3.5" aria-hidden="true" />
      {diff === 0 ? 'Same as yesterday' : `${Math.abs(diff)} ${diff > 0 ? 'more' : 'fewer'} than yesterday`}
    </span>
  )
}

export function TrendsScreen() {
  const { posts, error, updatedAt, now, reload } = useLivePosts()
  const [area, setArea] = useState('')
  const trends = useMemo(() => (posts ? analyse(posts, now, area || null) : null), [posts, now, area])
  const busiest = Math.max(1, ...(trends?.categories.map((c) => c.last24) ?? [1]))
  const seconds = updatedAt ? Math.max(0, Math.round((now - updatedAt) / 1000)) : null

  return (
    <>
      <PageHeader
        title="Live now"
        subtitle="What people are posting about, updated as it happens"
      />
      <div className="flex items-center gap-2 pb-3 text-sm text-muted" aria-live="polite">
        <span className="relative flex size-2.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-repost opacity-60" />
          <span className="relative inline-flex size-2.5 rounded-full bg-repost" />
        </span>
        {seconds === null
          ? 'Connecting…'
          : seconds < 10
            ? 'Updated just now'
            : seconds < 90
              ? `Updated ${seconds}s ago`
              : `Updated ${Math.round(seconds / 60)} min ago`}
      </div>

      <LocationSelect
        label="Where"
        value={area || null}
        onChange={(value) => setArea(value ?? '')}
        emptyLabel="All of Nigeria"
        includeStates
      />

      {error && <ErrorState error={error} retry={reload} />}
      {!trends && !error && <Loading label="Reading the latest posts" rows={2} />}

      {trends && (
        <div className="mt-4 space-y-5 pb-4">
          <section className="grid grid-cols-2 gap-3" aria-label="Totals">
            <div className="card p-4">
              <p className="text-3xl font-extrabold tracking-tight">{trends.lastHour}</p>
              <p className="text-sm text-muted">posts in the last hour</p>
            </div>
            <div className="card p-4">
              <p className="text-3xl font-extrabold tracking-tight">{trends.last24}</p>
              <p className="text-sm text-muted">posts in the last 24 hours</p>
            </div>
          </section>

          {trends.hotspots.length > 0 && (
            <section aria-labelledby="hot" className="space-y-2">
              <h2 id="hot" className="flex items-center gap-2 text-lg font-bold">
                <Flame className="size-5 text-danger-ink" aria-hidden="true" />
                Several reports right now
              </h2>
              {trends.hotspots.map((spot) => {
                const { short } = categoryOf(spot.category)
                return (
                  <Notice key={`${spot.area}${spot.category}`} tone="info">
                    <strong>
                      {spot.count} {short.toLowerCase()} reports
                    </strong>{' '}
                    in {spot.area} in the last 3 hours. These are posts from people, not confirmed
                    facts.
                  </Notice>
                )
              })}
            </section>
          )}

          {trends.last24 === 0 ? (
            <EmptyState icon={Activity} title="Nothing in the last 24 hours">
              {area ? 'Try all of Nigeria, or post what you see.' : 'Be the first to post what you see.'}
            </EmptyState>
          ) : (
            <>
              <section aria-labelledby="kinds">
                <h2 id="kinds" className="mb-2 text-lg font-bold">
                  What it is about
                </h2>
                <ul className="card divide-y divide-line">
                  {trends.categories.map((trend) => {
                    const { label, icon: Icon, fill } = categoryOf(trend.category)
                    return (
                      <li key={trend.category} className="p-3.5">
                        <div className="flex items-center gap-3">
                          <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl', fill)}>
                            <Icon className="size-5" aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="font-semibold">{label}</span>
                              <span className="font-bold">{trend.last24}</span>
                            </div>
                            <div
                              className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line"
                              aria-hidden="true"
                            >
                              <div
                                className="h-full rounded-full bg-violet transition-[width] duration-500"
                                style={{ width: `${(trend.last24 / busiest) * 100}%` }}
                              />
                            </div>
                            <p className="mt-1 flex flex-wrap gap-x-2 text-xs">
                              <Change trend={trend} />
                              {trend.lastHour > 0 && (
                                <span className="text-muted">• {trend.lastHour} in the last hour</span>
                              )}
                            </p>
                          </div>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </section>

              {trends.areas.length > 0 && (
                <section aria-labelledby="places">
                  <h2 id="places" className="mb-2 text-lg font-bold">
                    Busiest places
                  </h2>
                  <ol className="card divide-y divide-line">
                    {trends.areas.map(({ area: name, count, top }) => (
                      <li key={name}>
                        <Link
                          href={`/explore?location=${encodeURIComponent(name)}`}
                          className="flex min-h-14 items-center gap-3 px-3.5 py-2 hover:bg-ink/5"
                        >
                          <MapPin className="size-4 shrink-0 text-muted" aria-hidden="true" />
                          <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
                          <CategoryPill id={top} />
                          <span className="w-6 text-right font-bold">{count}</span>
                        </Link>
                      </li>
                    ))}
                  </ol>
                </section>
              )}

              {trends.words.length > 0 && (
                <section aria-labelledby="words">
                  <h2 id="words" className="mb-2 text-lg font-bold">
                    Words people are using
                  </h2>
                  <ul className="flex flex-wrap gap-2">
                    {trends.words.map(({ word, count }) => (
                      <li key={word}>
                        <Link
                          href={`/explore?q=${encodeURIComponent(word)}`}
                          className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 text-sm font-medium hover:border-ink/40"
                        >
                          {word}
                          <span className="text-xs text-muted">{count}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section aria-labelledby="newest">
                <h2 id="newest" className="mb-2 text-lg font-bold">
                  Newest posts
                </h2>
                <ul className="card divide-y divide-line">
                  {trends.latest.map((post) => (
                    <li key={post.id}>
                      <Link href={postHref(post.id)} className="block px-3.5 py-3 hover:bg-ink/5">
                        <p className="font-semibold">{post.headline || post.body}</p>
                        <p className="mt-0.5 text-sm text-muted">
                          {post.location ?? 'No place given'} • {timeAgo(post.createdAt, now)}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}

          <p className="text-sm text-muted">
            This board counts and compares what people post. RELLO does not check whether a post is
            true. In an emergency, call 112.
          </p>
        </div>
      )}
    </>
  )
}
