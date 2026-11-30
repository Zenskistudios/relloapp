'use client'

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { getRepository } from './index'
import type { RelloRepository } from './repository'

const never = () => () => {}

/** Null while the page is being rendered on the server. */
export function useRepository(): RelloRepository | null {
  const inBrowser = useSyncExternalStore(
    never,
    () => true,
    () => false,
  )
  return inBrowser ? getRepository() : null
}

export interface Query<T> {
  data: T | undefined
  error: Error | null
  /** True until the first result for the current key arrives. */
  loading: boolean
  reload: () => void
}

/**
 * Reads from the repository and reads again whenever saved data changes.
 * `key` must change whenever `read` would ask for something different.
 */
export function useQuery<T>(
  key: string,
  read: (repository: RelloRepository) => Promise<T>,
): Query<T> {
  const repository = useRepository()
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ key: string; data?: T; error: Error | null } | null>(null)

  useEffect(() => {
    if (!repository) return
    let latest = 0
    let active = true
    const run = () => {
      const mine = ++latest
      read(repository).then(
        (data) => {
          if (active && mine === latest) setResult({ key, data, error: null })
        },
        (error: unknown) => {
          if (!active || mine !== latest) return
          const failure = error instanceof Error ? error : new Error(String(error))
          // A failed refresh leaves what is already on screen where it is.
          setResult((shown) =>
            shown?.key === key && shown.data !== undefined ? shown : { key, error: failure },
          )
        },
      )
    }
    run()
    const unsubscribe = repository.subscribe(run)
    return () => {
      active = false
      unsubscribe()
    }
    // `read` is described completely by `key`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repository, key, attempt])

  const current = result?.key === key ? result : null
  const reload = useCallback(() => {
    setResult(null)
    setAttempt((n) => n + 1)
  }, [])

  return {
    data: current?.data,
    error: current?.error ?? null,
    loading: current === null,
    reload,
  }
}

export const useViewer = () => useQuery('viewer', (repository) => repository.getViewer())
