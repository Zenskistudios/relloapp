'use client'

import { LockKeyhole } from 'lucide-react'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState, ErrorState, Loading } from '@/components/ui/States'
import { useViewer } from '@/data/hooks'
import type { Viewer } from '@/data/types'
import { signInHref, signUpHref } from '@/lib/navigation'

/** Shows its content only to a signed-in person; offers sign-in to everyone else. */
export function RequireAccount({
  reason,
  children,
}: {
  /** Finishes the sentence "Sign in to …". */
  reason: string
  children: (viewer: Viewer) => ReactNode
}) {
  const viewer = useViewer()
  const pathname = usePathname()

  if (viewer.loading) return <Loading />
  if (viewer.error) return <ErrorState error={viewer.error} retry={viewer.reload} />
  if (!viewer.data) {
    // Only reached in the browser, once we know nobody is signed in.
    const here = pathname + window.location.search
    return (
      <EmptyState
        icon={LockKeyhole}
        title={`Sign in to ${reason}`}
        action={
          <>
            <ButtonLink href={signInHref(here)}>Sign in</ButtonLink>
            <ButtonLink href={signUpHref(here)} variant="outline">
              Join RELLO
            </ButtonLink>
          </>
        }
      >
        You can read RELLO without an account.
      </EmptyState>
    )
  }
  return children(viewer.data)
}
