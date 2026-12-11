'use client'

import { useEffect, useState } from 'react'
import { useRepository } from '@/data/hooks'
import type { PostView } from '@/data/types'

const REFRESH_MS = 30_000

export interface LivePosts {
  posts: PostView[] | undefined
  error: Error | null
  /** When the posts were last read, in milliseconds. */
  updatedAt: number | null
  /** Moves forward every few seconds so "updated 12s ago" stays true. */
  now: number
  reload: () => void
}

/**
 * Reads all posts, and reads them again every half minute and whenever something is
 * posted in this browser. A failed refresh keeps what is already on screen.
 */
export function useLivePosts(): LivePosts {
  const repository = useRepository()
  const [state, setState] = useState<{ posts?: PostView[]; error: Error | null; at: number | null }>({
    error: null,
    at: null,
  })
  const [now, setNow] = useState(() => Date.now())
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!repository) return
    let active = true
    const run = () => {
      repository.listPosts().then(
        (posts) => active && setState({ posts, error: null, at: Date.now() }),
        (error: unknown) =>
          active &&
          setState((shown) => ({
            ...shown,
            error: error instanceof Error ? error : new Error(String(error)),
          })),
      )
    }
    run()
    const timer = setInterval(run, REFRESH_MS)
    const unsubscribe = repository.subscribe(run)
    return () => {
      active = false
      clearInterval(timer)
      unsubscribe()
    }
  }, [repository, attempt])

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 5_000)
    return () => clearInterval(timer)
  }, [])

  return {
    posts: state.posts,
    error: state.posts ? null : state.error,
    updatedAt: state.at,
    now,
    reload: () => setAttempt((n) => n + 1),
  }
}
