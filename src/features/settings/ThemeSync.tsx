'use client'

import { useEffect } from 'react'
import { applyTheme, readTheme } from '@/lib/theme'

/** Keeps "follow my phone" accurate when the phone switches between light and dark. */
export function ThemeSync() {
  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const sync = () => applyTheme(readTheme())
    sync()
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])
  return null
}
