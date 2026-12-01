'use client'

import { ArrowLeft } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect } from 'react'
import { IconButton } from '@/components/ui/Button'

let moves = 0
let last: string | null = null

/** Counts page changes inside the app, so "Back" never leaves RELLO by surprise. */
export function HistoryTracker() {
  return (
    <Suspense fallback={null}>
      <Tracker />
    </Suspense>
  )
}

function Tracker() {
  const pathname = usePathname()
  const params = useSearchParams()
  // These say which page it is. Others, such as filters and tabs, do not.
  const page = [pathname, params.get('id'), params.get('name'), params.get('user')].join(' ')
  useEffect(() => {
    if (last !== null && last !== page) moves += 1
    last = page
  }, [page])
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
