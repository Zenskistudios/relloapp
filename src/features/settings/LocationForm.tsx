'use client'

import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { LocationSelect } from '@/components/ui/Field'
import { useToast } from '@/components/ui/Toast'
import type { Settings } from '@/data/types'
import { useAction } from '@/features/auth/useAction'

export function LocationForm({ settings }: { settings: Settings }) {
  const act = useAction()
  const toast = useToast()
  const [location, setLocation] = useState(settings.defaultLocation)
  const [pending, setPending] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setPending(true)
    if (await act((r) => r.updateSettings({ ...settings, defaultLocation: location }))) {
      toast('Location saved.')
    }
    setPending(false)
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <LocationSelect
        label="Default location for new posts"
        emptyLabel="No default location"
        hint="It is filled in when you write a post. You can change or remove it each time. RELLO does not track where you are."
        value={location}
        onChange={setLocation}
      />
      <Button
        type="submit"
        variant="lavender"
        size="lg"
        block
        pending={pending}
        disabled={location === settings.defaultLocation}
      >
        Save location
      </Button>
    </form>
  )
}
