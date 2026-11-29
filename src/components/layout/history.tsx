'use client'

import { ArrowLeft } from 'lucide-react'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { IconButton } from '@/components/ui/Button'

let moves = 0
let last: string | null = null

/** Counts page changes inside the app, so "Back" never leaves RELLO by surprise. */
export function HistoryTracker() {
  const pathname = usePathname()
  useEffect(() => {
    if (last !== null && last !== pathname) moves += 1
    last = pathname
  }, [pathname])
  return null
}

export function useGoBack(fallback = '/home') {
  const router = useRouter()
  return () => {
    if (moves > 0) router.back()
    else router.push(fallback)
  }
}

export function BackButton({ fallback, className }: { fallback?: string; className?: string }) {
  const goBack = useGoBack(fallback)
  return (
    <IconButton label="Go back" onClick={goBack} className={className}>
      <ArrowLeft className="size-6" />
    </IconButton>
  )
}
