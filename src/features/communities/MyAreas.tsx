'use client'

import { MapPin, Users } from 'lucide-react'
import Link from 'next/link'
import { useQuery } from '@/data/hooks'
import { useT } from '@/lib/i18n'
import { shortLocation } from '@/lib/locations'

/** A row on Home: the areas you joined, and a way to find more. */
export function MyAreas() {
  const t = useT()
  const mine = useQuery('areas:mine', async (r) => ((await r.getViewer()) ? r.listMyAreas() : []))
  const chip =
    'inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-lavender-soft px-3.5 text-sm font-semibold hover:bg-ink/10'
  return (
    <nav aria-label={t('My areas')} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
      {mine.data?.map((area) => (
        <Link key={area} href={`/community?name=${encodeURIComponent(area)}`} className={chip}>
          <MapPin className="size-4" aria-hidden="true" />
          {shortLocation(area)}
        </Link>
      ))}
      <Link href="/communities" className={chip}>
        <Users className="size-4" aria-hidden="true" />
        {mine.data?.length ? t('Find more areas') : t('Join your area')}
      </Link>
    </nav>
  )
}
