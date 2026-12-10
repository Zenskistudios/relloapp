'use client'

import { Download, Share, X } from 'lucide-react'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { Button, IconButton } from '@/components/ui/Button'
import { useDismissed } from '@/lib/preferences'

type InstallEvent = Event & { prompt: () => Promise<void> }

/** Offers to put RELLO on the Home Screen. Hidden once installed or closed. */
const noSubscription = () => () => undefined

/** What this browser is: already installed, an iPhone/iPad, or anything else. */
function where(): 'installed' | 'ios' | 'other' {
  const standalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  if (standalone) return 'installed'
  return /iphone|ipad|ipod/i.test(navigator.userAgent) ? 'ios' : 'other'
}

export function InstallPrompt() {
  const [closed, close] = useDismissed('install-prompt')
  const [event, setEvent] = useState<InstallEvent | null>(null)
  const [justInstalled, setJustInstalled] = useState(false)
  // On the server it counts as installed, so nothing flashes before the page is ready.
  const place = useSyncExternalStore(noSubscription, where, () => 'installed' as const)
  const ios = place === 'ios'
  const installed = place === 'installed' || justInstalled

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setEvent(e as InstallEvent)
    }
    const onInstalled = () => setJustInstalled(true)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (closed || installed || (!event && !ios)) return null

  return (
    <div className="flex items-start gap-3 rounded-xl border-[1.5px] border-line bg-lavender-soft py-3 pr-1 pl-3.5 text-sm">
      <Download className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <div className="flex-1">
        <p className="font-bold">Add RELLO to your Home Screen</p>
        {event ? (
          <>
            <p className="mt-0.5">Open it like an app, with one tap.</p>
            <Button
              className="mt-2"
              onClick={() => {
                void event.prompt().finally(() => setEvent(null))
              }}
            >
              Add to Home Screen
            </Button>
          </>
        ) : (
          <p className="mt-0.5">
            Tap <Share className="inline size-4 align-text-bottom" aria-label="Share" /> in Safari, then
            &ldquo;Add to Home Screen&rdquo;.
          </p>
        )}
      </div>
      <IconButton label="Close this message" onClick={close}>
        <X className="size-4" />
      </IconButton>
    </div>
  )
}
