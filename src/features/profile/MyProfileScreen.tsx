'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Loading } from '@/components/ui/States'
import { RequireAccount } from '@/features/auth/RequireAccount'
import { profileHref } from '@/lib/navigation'

function GoToProfile({ username }: { username: string }) {
  const router = useRouter()
  useEffect(() => router.replace(profileHref(username)), [router, username])
  return <Loading label="Opening your profile" rows={1} />
}

/** /profile is a shortcut to your own public page. */
export function MyProfileScreen() {
  return (
    <>
      <PageHeader title="Profile" />
      <RequireAccount reason="see your profile">
        {(viewer) => <GoToProfile username={viewer.user.username} />}
      </RequireAccount>
    </>
  )
}
