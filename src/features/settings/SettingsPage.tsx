'use client'

import type { ReactNode } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { ErrorState, Loading } from '@/components/ui/States'
import { useQuery } from '@/data/hooks'
import type { Settings, Viewer } from '@/data/types'
import { RequireAccount } from '@/features/auth/RequireAccount'

/** The frame shared by each settings screen. */
export function SettingsPage({
  title,
  children,
}: {
  title: string
  children: (viewer: Viewer) => ReactNode
}) {
  return (
    <>
      <PageHeader title={title} back="/settings" />
      <RequireAccount reason="change your settings">
        {(viewer) => <div key={viewer.user.id}>{children(viewer)}</div>}
      </RequireAccount>
    </>
  )
}

export function WithSettings({
  viewer,
  children,
}: {
  viewer: Viewer
  children: (settings: Settings) => ReactNode
}) {
  const settings = useQuery(`settings:${viewer.user.id}`, (r) => r.getSettings())
  if (settings.loading) return <Loading rows={1} />
  if (settings.error || !settings.data) {
    return <ErrorState error={settings.error} retry={settings.reload} />
  }
  return children(settings.data)
}
