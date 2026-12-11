import { useSyncExternalStore } from 'react'

const KEY = 'rello-near-me'
const CHANGED = 'rello-near-me-change'

/** The state of a place: "Ikeja, Lagos" is in Lagos, "Bodija, Ibadan, Oyo" is in Oyo. */
export const stateOf = (place: string) => place.slice(place.lastIndexOf(', ') + 2)

/** The area the person asked to see posts from. Kept on this device only. */
export function readNearMe(): string | null {
  try {
    return localStorage.getItem(KEY) || null
  } catch {
    return null
  }
}

export function saveNearMe(area: string | null) {
  try {
    if (area) localStorage.setItem(KEY, area)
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

export const useNearMe = () => useSyncExternalStore(subscribe, readNearMe, () => null)
