'use client'

import {
  Bell,
  ChevronRight,
  FileText,
  Flag,
  KeyRound,
  LogOut,
  Mail,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Lock,
  UserRound,
  type LucideIcon,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { ConfirmDialog } from '@/components/ui/Dialog'
import { useToast } from '@/components/ui/Toast'
import { useRepository } from '@/data/hooks'
import { RequireAccount } from '@/features/auth/RequireAccount'
import { useSignOut } from '@/features/auth/useSignOut'
import { IS_SHARED } from '@/lib/backend'
import { useT } from '@/lib/i18n'
import { AppearanceSetting } from './AppearanceSetting'
import { LanguageSetting } from './LanguageSetting'
import { DataSaverSetting } from './DataSaverSetting'

const rowClass = 'flex min-h-14 w-full items-center gap-4 px-4 text-left font-medium hover:bg-ink/[0.04]'

type Row = [href: string, label: string, icon: LucideIcon]

function Group({ title, rows }: { title: string; rows: Row[] }) {
  const t = useT()
  return (
    <section aria-label={t(title)}>
      <h2 className="mb-2 text-lg font-bold">{t(title)}</h2>
      <ul className="card divide-y divide-line overflow-hidden">
        {rows.map(([href, label, Icon]) => (
          <li key={href}>
            <Link href={href} className={rowClass}>
              <Icon className="size-5" aria-hidden="true" />
              <span className="flex-1">{t(label)}</span>
              <ChevronRight className="size-5 text-muted" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function SettingsScreen() {
  const repository = useRepository()
  const router = useRouter()
  const toast = useToast()
  const signOut = useSignOut()
  const t = useT()
  const [resetting, setResetting] = useState(false)

  return (
    <>
      <PageHeader title="Settings" back="/profile" />
      <RequireAccount reason="change your settings">
        {(viewer) => (
          <div className="space-y-6">
            <p className="text-sm text-muted">
              Signed in as <strong>@{viewer.user.username}</strong>
              {viewer.isDemo ? ' (demo account)' : ` • ${viewer.email}`}
            </p>
            <Group
              title="Account"
              rows={[
                ['/settings/profile', 'Edit profile', UserRound],
                ...(viewer.hasPassword || viewer.isDemo
                  ? [['/settings/password', 'Change password', KeyRound] as Row]
                  : []),
                ['/settings/location', 'Location settings', MapPin],
              ]}
            />
            <AppearanceSetting />
            <LanguageSetting />
            <DataSaverSetting />
            <Group
              title="Privacy & safety"
              rows={[
                ['/settings/privacy', 'Privacy settings', Lock],
                ['/settings/notifications', 'Notification preferences', Bell],
                ['/settings/report', 'Report a problem', Flag],
              ]}
            />
            <Group
              title="About"
              rows={[
                ['/privacy', 'Privacy policy', ShieldCheck],
                ['/terms', 'Terms of service', FileText],
                ['/contact', 'Contact', Mail],
              ]}
            />
            <div className="card divide-y divide-line overflow-hidden">
              <button type="button" className={`${rowClass} text-danger-ink`} onClick={() => void signOut()}>
                <LogOut className="size-5" aria-hidden="true" />
                {t('Sign out')}
              </button>
              {!IS_SHARED && (
                <button type="button" className={rowClass} onClick={() => setResetting(true)}>
                  <RotateCcw className="size-5" aria-hidden="true" />
                  Reset this preview
                </button>
              )}
            </div>
            <ConfirmDialog
              open={resetting}
              onClose={() => setResetting(false)}
              title="Reset this preview?"
              confirmLabel="Erase and reset"
              onConfirm={async () => {
                router.push('/home')
                await repository!.reset()
                toast('The sample data is back.')
              }}
            >
              Every account, post, story and setting saved in this browser will be erased, and the
              sample data will be put back. This cannot be undone.
            </ConfirmDialog>
          </div>
        )}
      </RequireAccount>
    </>
  )
}
