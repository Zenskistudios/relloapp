'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { Station } from './stations'

export type RadioStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error'

interface RadioApi {
  station: Station | null
  status: RadioStatus
  play: (station: Station) => void
  /** Pause when playing, and come back to the live broadcast when resuming. */
  toggle: () => void
  stop: () => void
}

const RadioContext = createContext<RadioApi | null>(null)

export function useRadio(): RadioApi {
  const api = useContext(RadioContext)
  if (!api) throw new Error('useRadio must be used inside RadioProvider')
  return api
}

/**
 * Holds the one audio player for the whole app. It lives above the pages, so the radio
 * keeps playing while people move around RELLO.
 */
export function RadioProvider({ children }: { children: React.ReactNode }) {
  const audio = useRef<HTMLAudioElement>(null)
  const [state, setState] = useState<{ station: Station | null; status: RadioStatus }>({
    station: null,
    status: 'idle',
  })

  const start = useCallback((station: Station) => {
    const element = audio.current
    if (!element) return
    setState({ station, status: 'loading' })
    element.src = station.url
    element.load()
    element.play().catch(() => {
      setState((now) => (now.station?.id === station.id ? { ...now, status: 'error' } : now))
    })
  }, [])

  const stop = useCallback(() => {
    const element = audio.current
    if (element) {
      element.pause()
      element.removeAttribute('src')
      element.load()
    }
    setState({ station: null, status: 'idle' })
  }, [])

  const toggle = useCallback(() => {
    const element = audio.current
    if (!element || !state.station) return
    if (state.status === 'playing' || state.status === 'loading') element.pause()
    else start(state.station)
  }, [start, state])

  // Lock-screen and headphone buttons.
  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    const { station } = state
    navigator.mediaSession.metadata = station
      ? new MediaMetadata({ title: station.name, artist: 'RELLO Radio' })
      : null
    navigator.mediaSession.setActionHandler('play', station ? () => start(station) : null)
    navigator.mediaSession.setActionHandler('pause', () => audio.current?.pause())
    navigator.mediaSession.setActionHandler('stop', stop)
  }, [state, start, stop])

  const api = useMemo<RadioApi>(
    () => ({ ...state, play: start, toggle, stop }),
    [state, start, toggle, stop],
  )

  return (
    <RadioContext.Provider value={api}>
      {children}
      <audio
        ref={audio}
        preload="none"
        onPlaying={() => setState((now) => (now.station ? { ...now, status: 'playing' } : now))}
        onWaiting={() =>
          setState((now) => (now.status === 'playing' ? { ...now, status: 'loading' } : now))
        }
        onPause={() =>
          setState((now) =>
            now.station && now.status !== 'error' ? { ...now, status: 'paused' } : now,
          )
        }
        onError={() => {
          // Clearing the player on purpose also raises an error. That is not a failure.
          if (!audio.current?.getAttribute('src')) return
          setState((now) => (now.station ? { ...now, status: 'error' } : now))
        }}
      />
    </RadioContext.Provider>
  )
}
