'use client'

import { BellRing } from 'lucide-react'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { Button } from '@/components/ui/Button'
import { Notice } from '@/components/ui/States'
import { useToast } from '@/components/ui/Toast'
import { UseMyLocation } from '@/components/ui/UseMyLocation'
import { useAction } from '@/features/auth/useAction'
import { readNearMe, stateOf } from '@/lib/nearMe'
import { currentPushSubscription, pushSupported, subscribeThisPhone, unsubscribeThisPhone } from '@/lib/push'

const AREA_KEY = 'rello-push-area'

const savedArea = () => {
  try {
    return localStorage.getItem(AREA_KEY)
  } catch {
    return null
  }
}

/** Phone alerts for new posts in one state. Nothing is asked until a button is tapped. */
export function PushSetting() {
  const act = useAction()
  const toast = useToast()
  const ready = useSyncExternalStore(
    () => () => undefined,
    pushSupported,
    () => false,
  )
  const [on, setOn] = useState(false)
  const [area, setArea] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!pushSupported()) return
    currentPushSubscription().then(
      (subscription) => {
        setArea(savedArea() ?? readNearMe())
        setOn(subscription !== null && savedArea() !== null)
      },
      () => undefined,
    )
  }, [])

  if (!ready) return null

  const turnOn = async () => {
    if (!area) return
    setBusy(true)
    const phone = await subscribeThisPhone()
    if (!phone.ok) {
      toast(
        phone.reason === 'denied'
          ? 'Alerts are blocked for this site. Allow notifications in your browser settings, then try again.'
          : 'Could not turn on alerts on this phone.',
      )
    } else if (await act((r) => r.savePushSubscription({ ...phone, area }))) {
      try {
        localStorage.setItem(AREA_KEY, area)
      } catch {
        // Not saved on this device; alerts still work.
      }
      setOn(true)
      toast(`Alerts are on for ${area}.`)
    }
    setBusy(false)
  }

  const turnOff = async () => {
    setBusy(true)
    const endpoint = await unsubscribeThisPhone().catch(() => null)
    if (endpoint) await act((r) => r.removePushSubscription(endpoint))
    try {
      localStorage.removeItem(AREA_KEY)
    } catch {
      // Nothing to clear.
    }
    setOn(false)
    toast('Alerts are off.')
    setBusy(false)
  }

  return (
    <section aria-label="Phone alerts" className="space-y-3">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <BellRing className="size-5" aria-hidden="true" />
        Phone alerts
      </h2>
      <div className="card space-y-3 p-4">
        <p className="text-sm text-muted">
          Get a notification when someone posts something new in your state. Your exact position is
          never saved or sent.
        </p>
        {on ? (
          <>
            <p className="font-semibold">Alerts are on for {area}.</p>
            <Button variant="outline" onClick={turnOff} pending={busy}>
              Turn off alerts
            </Button>
          </>
        ) : area ? (
          <>
            <p className="font-semibold">Alerts for {area}</p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={turnOn} pending={busy}>
                Turn on alerts
              </Button>
              <Button variant="ghost" onClick={() => setArea(null)}>
                Change area
              </Button>
            </div>
          </>
        ) : (
          <UseMyLocation
            label="Find my area"
            className=""
            onFound={(place) => setArea(stateOf(place))}
          />
        )}
      </div>
      <Notice>On iPhone, add RELLO to your Home Screen first. Alerts only work from the installed app.</Notice>
    </section>
  )
}
