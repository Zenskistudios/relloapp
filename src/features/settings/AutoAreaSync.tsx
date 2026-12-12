'use client'

import { useEffect } from 'react'
import { useRepository } from '@/data/hooks'
import { locateState, locationAlreadyAllowed, useAutoArea } from '@/lib/autoArea'
import { readNearMe, saveNearMe } from '@/lib/nearMe'
import { currentPushSubscription, PUSH_AREA_KEY, pushKeys } from '@/lib/push'

/**
 * For people who switched on "Keep my area up to date": on opening the app, refresh the state.
 * It only runs if location was already allowed, so it never pops up a question by surprise.
 */
export function AutoAreaSync() {
  const on = useAutoArea()
  const repository = useRepository()

  useEffect(() => {
    if (!on) return
    let cancelled = false
    void (async () => {
      if (!(await locationAlreadyAllowed())) return
      const found = await locateState()
      if (cancelled || !found.ok) return
      if (readNearMe() !== found.state) saveNearMe(found.state)
      try {
        if (localStorage.getItem(PUSH_AREA_KEY) === found.state) return
        const phone = await currentPushSubscription()
        const keys = phone && pushKeys(phone)
        if (!keys || !localStorage.getItem(PUSH_AREA_KEY) || !repository) return
        await repository.savePushSubscription({ ...keys, area: found.state })
        localStorage.setItem(PUSH_AREA_KEY, found.state)
      } catch {
        // Alerts keep the old state until the next time; nothing else is affected.
      }
    })()
    return () => {
      cancelled = true
    }
  }, [on, repository])

  return null
}
