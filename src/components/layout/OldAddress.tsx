'use client'

import { useEffect } from 'react'
import { oldAddress } from '@/lib/navigation'

/** Sends a link from the earlier version of RELLO to the page it meant. */
export function OldAddress() {
  useEffect(() => {
    const to = oldAddress(window.location.pathname)
    if (to) window.location.replace(to)
  }, [])
  return null
}
