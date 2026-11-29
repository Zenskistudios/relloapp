'use client'

import { LogIn, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Notice } from '@/components/ui/States'
import { messageFor } from '@/data/errors'
import { useRepository } from '@/data/hooks'

/** The ways in below the form: Google (once there is a backend) and the demo account. */
export function AlternativeSignIn({ onSignedIn }: { onSignedIn: () => void }) {
  const repository = useRepository()
  const [message, setMessage] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const demo = async () => {
    if (!repository) return
    setPending(true)
    try {
      await repository.signInAsDemo()
      onSignedIn()
    } catch (error) {
      setMessage(messageFor(error))
      setPending(false)
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 text-sm text-muted" aria-hidden="true">
        <span className="h-px flex-1 bg-ink/15" />
        or
        <span className="h-px flex-1 bg-ink/15" />
      </div>
      <Button
        variant="soft"
        size="lg"
        block
        onClick={() =>
          setMessage(
            'Google sign-in is not available in this preview. It will be switched on when RELLO is connected to its server.',
          )
        }
      >
        <LogIn className="size-5" aria-hidden="true" />
        Continue with Google
      </Button>
      <Button variant="soft" size="lg" block pending={pending} onClick={demo}>
        <UserRound className="size-5" aria-hidden="true" />
        Try the demo account
      </Button>
      {message && <Notice>{message}</Notice>}
    </div>
  )
}

export function LocalAccountNote() {
  return (
    <Notice>
      <strong>Preview:</strong> accounts are saved only in this browser. They do not work on other
      devices. Do not use a password you use anywhere else.
    </Notice>
  )
}
