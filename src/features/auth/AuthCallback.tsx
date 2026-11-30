'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { ButtonLink } from '@/components/ui/Button'
import { Loading, Notice } from '@/components/ui/States'
import { messageFor } from '@/data/errors'
import { useRepository } from '@/data/hooks'
import { readReturnTo } from '@/lib/returnTo'

/** Google and email links send people back here. */
export function AuthCallback() {
  const repository = useRepository()
  const router = useRouter()
  const [problem, setProblem] = useState<string | null>(null)

  useEffect(() => {
    if (!repository) return
    let active = true
    repository.finishSignIn().then(
      (viewer) => {
        if (!active) return
        if (viewer) router.replace(readReturnTo())
        else setProblem('Sign-in didn’t finish. Please try again.')
      },
      (error: unknown) => {
        if (active) setProblem(messageFor(error))
      },
    )
    return () => {
      active = false
    }
  }, [repository, router])

  if (!problem) return <Loading />
  return (
    <div className="space-y-4">
      <Notice tone="error">{problem}</Notice>
      <ButtonLink href="/signin" variant="lavender" size="lg" block>
        Try again
      </ButtonLink>
    </div>
  )
}
