'use client'

import { MapPin, X } from 'lucide-react'
import { UseMyLocation } from '@/components/ui/UseMyLocation'
import { saveAutoArea } from '@/lib/autoArea'
import { saveNearMe, stateOf } from '@/lib/nearMe'

/** Lets Home show only posts from the person's own state. Asks the phone only when tapped. */
export function NearMe({ area }: { area: string | null }) {
  if (!area) {
    return (
      <UseMyLocation
        label="Show posts near me"
        className=""
        onFound={(place) => saveNearMe(stateOf(place))}
      />
    )
  }
  return (
    <div className="flex items-center gap-2">
      <span className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-lavender-soft py-1 pr-1 pl-3.5 text-sm font-semibold">
        <MapPin className="size-4" aria-hidden="true" />
        Near me: {area}
        <button
          type="button"
          aria-label="Show posts from everywhere"
          onClick={() => {
            saveAutoArea(false)
            saveNearMe(null)
          }}
          className="grid size-8 place-items-center rounded-full hover:bg-ink/10"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </span>
    </div>
  )
}
