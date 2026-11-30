'use client'

import { LogIn, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Notice } from '@/components/ui/States'
import { messageFor } from '@/data/errors'
import { useRepository } from '@/data/hooks'
import { IS_SHARED, SIGN_IN } from '@/lib/backend'
import { rememberReturnTo } from '@/lib/returnTo'

/** Google, and in the local preview the demo account. */
export function AlternativeSignIn({
  next,
  onSignedIn,
}: {
  /** Where to go afterwards. */
  next: string
  onSignedIn: () => void
}) {
  const repository = useRepository()
  const [message, setMessage] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [leaving, setLeaving] = useState(false)

  const google = async () => {
    if (!repository) return
    setLeaving(true)
    setMessage(null)
    try {
      rememberReturnTo(next)
      await repository.signInWithGoogle()
    } catch (error) {
      setMessage(messageFor(error))
      setLeaving(false)
    }
  }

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
      {SIGN_IN.email && (
        <div className="flex items-center gap-3 text-sm text-muted" aria-hidden="true">
          <span className="h-px flex-1 bg-ink/15" />
          or
          <span className="h-px flex-1 bg-ink/15" />
        </div>
      )}
      <Button
        variant={SIGN_IN.email ? 'soft' : 'lavender'}
        size="lg"
        block
        pending={leaving}
        onClick={google}
      >
        <LogIn className="size-5" aria-hidden="true" />
        Continue with Google
      </Button>
      {SIGN_IN.demo && (
        <Button variant="soft" size="lg" block pending={pending} onClick={demo}>
          <UserRound className="size-5" aria-hidden="true" />
          Try the demo account
        </Button>
      )}
      {message && <Notice>{message}</Notice>}
    </div>
  )
}

export function LocalAccountNote() {
  if (IS_SHARED) return null
  return (
    <Notice>
      <strong>Preview:</strong> accounts are saved only in this browser. They do not work on other
      devices. Do not use a password you use anywhere else.
    </Notice>
  )
}
