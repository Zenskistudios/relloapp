'use client'

import { useSearchParams } from 'next/navigation'
import type { CategoryId } from '@/data/types'
import { isCategoryId } from '@/lib/validation'

/** Changes the address without loading a page, so a filter survives "Back" and reloads. */
export function setParams(changes: Record<string, string | null>) {
  const url = new URL(window.location.href)
  for (const [key, value] of Object.entries(changes)) {
    if (value) url.searchParams.set(key, value)
    else url.searchParams.delete(key)
  }
  window.history.replaceState(null, '', url)
}

export function useCategoryParam(): [CategoryId | null, (value: CategoryId | null) => void] {
  const raw = useSearchParams().get('category')
  return [isCategoryId(raw) ? raw : null, (value) => setParams({ category: value })]
}
