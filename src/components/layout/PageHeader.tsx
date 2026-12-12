'use client'

import type { ReactNode } from 'react'
import { useT } from '@/lib/i18n'
import { BackButton } from './history'

/** The top of a screen: optional back button, title, and actions on the right. */
export function PageHeader({
  title,
  subtitle,
  back,
  actions,
}: {
  title: string
  subtitle?: string
  /** Where "Back" goes if there is nowhere in the app to go back to. */
  back?: string
  actions?: ReactNode
}) {
  const t = useT()
  return (
    <header className="mb-3 flex items-start gap-1 pt-3">
      {back && <BackButton fallback={back} className="-ml-2.5" />}
      <div className="min-w-0 flex-1">
        <h1 className="text-2xl leading-11 font-bold">{t(title)}</h1>
        {subtitle && <p className="-mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center">{actions}</div>}
    </header>
  )
}
