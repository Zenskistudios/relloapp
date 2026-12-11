'use client'

import { LocateFixed } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { nearestPlace } from '@/lib/nearestPlace'

type Result = 'idle' | 'asking' | 'denied' | 'unavailable' | 'outside'

/**
 * Asks the phone where it is, only when tapped, and passes back the closest
 * listed place. The exact position is never saved or sent.
 */
export function UseMyLocation({
  onFound,
  label = 'Use my location',
  className = '-mt-2',
}: {
  onFound: (place: string) => void
  label?: string
  className?: string
}) {
  const [state, setState] = useState<Result>('idle')

  const ask = () => {
    if (!('geolocation' in navigator)) return setState('unavailable')
    setState('asking')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const place = nearestPlace(coords.latitude, coords.longitude)
        if (!place) return setState('outside')
        setState('idle')
        onFound(place)
      },
      (error) => setState(error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable'),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 },
    )
  }

  const message = {
    idle: '',
    asking: 'Finding your area\u2026',
    denied: 'Location is blocked. Allow it for this site in your browser settings, or pick your area from the list.',
    unavailable: 'We could not get your location. Pick your area from the list.',
    outside: 'We could not match your location to an area on the list. Pick it from the list.',
  }[state]

  return (
    <div className={`${className} space-y-1`}>
      <Button type="button" variant="outline" onClick={ask} pending={state === 'asking'}>
        <LocateFixed className="size-4" aria-hidden="true" />
        {label}
      </Button>
      <p className="text-sm text-muted" role="status">
        {message || 'Your exact position is not saved. Only the area name is used.'}
      </p>
    </div>
  )
}
