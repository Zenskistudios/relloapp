'use client'

import { MapPin, Users } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { SearchBar } from '@/components/ui/SearchBar'
import { ErrorState, Loading } from '@/components/ui/States'
import { useQuery } from '@/data/hooks'
import { ALL_LOCATIONS, shortLocation } from '@/lib/locations'

const href = (area: string) => `/community?name=${encodeURIComponent(area)}`

function AreaLink({ area, members }: { area: string; members?: number }) {
  return (
    <Link
      href={href(area)}
      className="flex min-h-14 items-center justify-between gap-3 rounded-xl px-3 py-2 hover:bg-ink/5"
    >
      <span className="flex min-w-0 items-center gap-2">
        <MapPin className="size-4 shrink-0 text-muted" aria-hidden="true" />
        <span className="min-w-0">
          <span className="block truncate font-semibold">{shortLocation(area)}</span>
          <span className="block truncate text-sm text-muted">{area}</span>
        </span>
      </span>
      {members !== undefined && members > 0 && (
        <span className="shrink-0 text-sm text-muted">
          {members} {members === 1 ? 'member' : 'members'}
        </span>
      )}
    </Link>
  )
}

/** Find a community: the ones you joined, the busiest ones, and a search of every area. */
export function CommunitiesScreen() {
  const [query, setQuery] = useState('')
  const mine = useQuery('areas:mine', async (r) => ((await r.getViewer()) ? r.listMyAreas() : []))
  const counts = useQuery('areas:counts', (r) => r.listAreaCounts())

  const sizes = useMemo(() => new Map((counts.data ?? []).map((c) => [c.area, c.members])), [counts.data])
  const matches = useMemo(() => {
    const text = query.trim().toLowerCase()
    return text ? ALL_LOCATIONS.filter((a) => a.toLowerCase().includes(text)).slice(0, 40) : []
  }, [query])
  const popular = (counts.data ?? []).filter((c) => c.members > 0).slice(0, 8)

  return (
    <div className="space-y-5">
      <PageHeader
        title="Communities"
        subtitle="Join your area to follow what is happening there."
        back="/home"
      />
      <SearchBar label="Find an area" placeholder="Find an area, like Ikeja" value={query} onValueChange={setQuery} />

      {query.trim() ? (
        <section aria-label="Matching areas">
          {matches.length ? (
            <ul>
              {matches.map((area) => (
                <li key={area}>
                  <AreaLink area={area} members={sizes.get(area)} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted">No area matches “{query.trim()}”.</p>
          )}
        </section>
      ) : (
        <>
          <section aria-label="My areas" className="space-y-2">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Users className="size-5" aria-hidden="true" />
              My areas
            </h2>
            {mine.loading ? (
              <Loading label="Loading your areas" />
            ) : mine.error ? (
              <ErrorState error={mine.error} retry={mine.reload} />
            ) : mine.data?.length ? (
              <ul>
                {mine.data.map((area) => (
                  <li key={area}>
                    <AreaLink area={area} members={sizes.get(area)} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted">You have not joined an area yet. Search above, or try one below.</p>
            )}
          </section>

          <section aria-label="Popular areas" className="space-y-2">
            <h2 className="text-lg font-bold">{popular.length ? 'Popular areas' : 'Some areas to start with'}</h2>
            <ul>
              {(popular.length
                ? popular.map((c) => c.area)
                : ['Ikeja, Lagos', 'Lekki, Lagos', 'Yaba, Lagos', 'Garki, FCT Abuja', 'Wuse, FCT Abuja', 'Aba, Abia']
              ).map((area) => (
                <li key={area}>
                  <AreaLink area={area} members={sizes.get(area)} />
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  )
}
