'use client'

import { useSyncExternalStore } from 'react'

const KEY = 'rello-data-saver'
const CHANGED = 'rello-data-saver-change'

type Choice = 'on' | 'off' | null

type Connection = EventTarget & { saveData?: boolean }
const connection = (): Connection | undefined =>
  (navigator as Navigator & { connection?: Connection }).connection

function saved(): Choice {
  try {
    const value = localStorage.getItem(KEY)
    return value === 'on' || value === 'off' ? value : null
  } catch {
    return null
  }
}

/**
 * Data saver is on when the person turned it on here. If they have not chosen, it follows
 * the phone or browser's own "Data Saver" setting.
 */
export function dataSaverOn(): boolean {
  const choice = saved()
  if (choice) return choice === 'on'
  return connection()?.saveData === true
}

export function setDataSaver(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off')
  } catch {
    // A private window can refuse storage. The choice then lasts until the page closes.
  }
  window.dispatchEvent(new Event(CHANGED))
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange)
  window.addEventListener('storage', onChange)
  const live = connection()
  live?.addEventListener('change', onChange)
  return () => {
    window.removeEventListener(CHANGED, onChange)
    window.removeEventListener('storage', onChange)
    live?.removeEventListener('change', onChange)
  }
}

export const useDataSaver = () => useSyncExternalStore(subscribe, dataSaverOn, () => false)
