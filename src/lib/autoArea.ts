import { useSyncExternalStore } from 'react'
import { nearestPlace } from '@/lib/nearestPlace'
import { stateOf } from '@/lib/nearMe'

const KEY = 'rello-auto-area'
const CHANGED = 'rello-auto-area-change'

/** True when the person chose to keep their area up to date. Kept on this device only. */
export function readAutoArea(): boolean {
  try {
    return localStorage.getItem(KEY) === 'on'
  } catch {
    return false
  }
}

export function saveAutoArea(on: boolean) {
  try {
    if (on) localStorage.setItem(KEY, 'on')
    else localStorage.removeItem(KEY)
  } catch {
    // A private window can refuse storage. The choice then lasts until the page closes.
  }
  window.dispatchEvent(new Event(CHANGED))
}

const subscribe = (onChange: () => void) => {
  window.addEventListener(CHANGED, onChange)
  return () => window.removeEventListener(CHANGED, onChange)
}

export const useAutoArea = () => useSyncExternalStore(subscribe, readAutoArea, () => false)

export type AreaResult =
  | { ok: true; state: string }
  | { ok: false; reason: 'denied' | 'unavailable' | 'outside' }

/** Asks the phone where it is and returns only the state's name. The position itself is dropped. */
export function locateState(): Promise<AreaResult> {
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) return resolve({ ok: false, reason: 'unavailable' })
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const place = nearestPlace(coords.latitude, coords.longitude)
        resolve(place ? { ok: true, state: stateOf(place) } : { ok: false, reason: 'outside' })
      },
      (error) => resolve({ ok: false, reason: error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable' }),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 },
    )
  })
}

/** True only if the person has already allowed location, so nothing is ever asked unexpectedly. */
export async function locationAlreadyAllowed(): Promise<boolean> {
  try {
    return (await navigator.permissions.query({ name: 'geolocation' })).state === 'granted'
  } catch {
    return false
  }
}
