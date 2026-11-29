'use client'

import { useSyncExternalStore } from 'react'

/**
 * Small per-browser conveniences, such as a closed notice. Not app data: nothing
 * here belongs in the repository.
 */
const listeners = new Set<() => void>()
const memory = new Set<string>()

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

const read = (key: string) => {
  if (memory.has(key)) return true
  try {
    return window.localStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

/** `true` on the server, so a closed notice never flashes before it is hidden. */
export function useDismissed(name: string): [boolean, () => void] {
  const key = `rello.dismissed.${name}`
  const dismissed = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => true,
  )
  const dismiss = () => {
    memory.add(key)
    try {
      window.localStorage.setItem(key, '1')
    } catch {
      // Remembered until the page is closed.
    }
    for (const listener of listeners) listener()
  }
  return [dismissed, dismiss]
}
