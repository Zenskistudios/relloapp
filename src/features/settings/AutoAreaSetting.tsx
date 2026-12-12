'use client'

import { Switch } from '@/components/ui/Field'
import { useToast } from '@/components/ui/Toast'
import { locateState, saveAutoArea, useAutoArea } from '@/lib/autoArea'
import { saveNearMe } from '@/lib/nearMe'

const PROBLEM = {
  denied: 'Location is blocked. Allow it for this site in your browser settings, then try again.',
  unavailable: 'We could not get your location right now. Try again in a moment.',
  outside: 'We could not match your location to an area on our list.',
}

/** Optional: each time the app opens, update the area (never the exact position). */
export function AutoAreaSetting() {
  const toast = useToast()
  const on = useAutoArea()
  return (
    <div className="card px-4">
      <Switch
        label="Keep my area up to date"
        description="When you open RELLO, it checks which state you are in and updates Near me and your phone alerts. Only the state name is kept, never your exact position."
        checked={on}
        onChange={async (checked) => {
          if (!checked) return saveAutoArea(false)
          const found = await locateState()
          if (!found.ok) return toast(PROBLEM[found.reason])
          saveNearMe(found.state)
          saveAutoArea(true)
          toast(`Your area is ${found.state}.`)
        }}
      />
    </div>
  )
}
