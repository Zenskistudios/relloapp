'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { MediaChange, MediaRef, NewMedia } from '@/data/types'
import { mediaError, mediaKindOf } from '@/lib/validation'

/**
 * A picture or video being chosen in a form: what to show now, what to tell the
 * repository on save, and any problem with the chosen file.
 */
export function useMediaDraft(saved: MediaRef | null = null, imagesOnly = false) {
  const [picked, setPicked] = useState<{ file: File; url: string } | null>(null)
  const [removed, setRemoved] = useState(false)
  const [alt, setAlt] = useState(saved?.alt ?? '')
  const [error, setError] = useState<string | undefined>()
  const url = useRef<string | null>(null)

  const release = () => {
    if (url.current) URL.revokeObjectURL(url.current)
    url.current = null
  }
  useEffect(() => release, [])

  const choose = useCallback(
    (file: File) => {
      const problem = mediaError(file, { imagesOnly })
      setError(problem)
      if (problem) return
      release()
      url.current = URL.createObjectURL(file)
      setPicked({ file, url: url.current })
      setRemoved(false)
      setAlt('')
    },
    [imagesOnly],
  )

  const remove = () => {
    release()
    setPicked(null)
    setRemoved(true)
    setAlt('')
    setError(undefined)
  }

  const preview: MediaRef | null = picked
    ? { kind: mediaKindOf(picked.file.type)!, src: picked.url, alt }
    : removed || !saved
      ? null
      : saved

  const added: NewMedia | null = picked ? { file: picked.file, alt } : null
  const change: MediaChange = added
    ? { type: 'new', ...added }
    : removed
      ? { type: 'remove' }
      : { type: 'keep' }

  return {
    preview,
    change,
    added,
    alt,
    setAlt,
    choose,
    remove,
    error,
    setError,
    /** True when the file is new, so its description can still be written. */
    isNew: picked !== null,
    dirty: picked !== null || (removed && saved !== null),
  }
}

export type MediaDraft = ReturnType<typeof useMediaDraft>
