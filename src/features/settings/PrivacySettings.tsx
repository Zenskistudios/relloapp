'use client'

import { AtSign, Lock } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Switch, TextField } from '@/components/ui/Field'
import { Notice } from '@/components/ui/States'
import { useToast } from '@/components/ui/Toast'
import { RelloError, messageFor } from '@/data/errors'
import { useQuery, useRepository } from '@/data/hooks'
import type { Settings, Viewer } from '@/data/types'
import { useAction } from '@/features/auth/useAction'
import { IS_SHARED } from '@/lib/backend'
import { postHref } from '@/lib/navigation'
import { REASON_LABELS } from '@/lib/reports'
import { formatDateTime } from '@/lib/time'

const OPTIONS: Array<[keyof Settings['privacy'], string, string]> = [
  ['showLocationOnProfile', 'Show my location on my profile', 'Places you add to posts still show on those posts'],
  ['showRepostsOnProfile', 'Show my reposts on my profile', 'You can always see them yourself'],
  ['allowComments', 'Allow comments on my posts', 'Turning this off stops new comments from others'],
]

function MyReports() {
  const reports = useQuery('my-reports', (r) => r.listMyReports())
  if (!reports.data?.length) return null
  return (
    <section aria-labelledby="reports-title">
      <h2 id="reports-title" className="text-lg font-bold">
        Reports you made
      </h2>
      <p className="mb-2 text-sm text-muted">
        {IS_SHARED
          ? 'Sent to the people who run RELLO.'
          : 'Saved on this device. They have not been sent to anyone.'}
      </p>
      <ul className="card divide-y divide-line px-4">
        {reports.data.map((report) => (
          <li key={report.id} className="py-3">
            <p className="font-medium">{REASON_LABELS[report.reason]}</p>
            <p className="text-sm text-muted">
              {report.target.type === 'post' ? (
                <Link href={postHref(report.target.id)} className="underline">
                  A post
                </Link>
              ) : (
                'A story'
              )}{' '}
              • {formatDateTime(report.createdAt)}
            </p>
            {report.details && <p className="text-sm">{report.details}</p>}
          </li>
        ))}
      </ul>
    </section>
  )
}

function DeleteAccount({ viewer, onClose }: { viewer: Viewer; onClose: () => void }) {
  const repository = useRepository()
  const router = useRouter()
  const toast = useToast()
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState<string | undefined>()
  const [problem, setProblem] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!repository) return
    if (!confirmation) {
      return setError(viewer.hasPassword ? 'Enter your password.' : 'Type your username.')
    }
    setPending(true)
    try {
      await repository.deleteAccount(confirmation)
      toast('Your account has been deleted.')
      router.replace('/home')
    } catch (failure) {
      setPending(false)
      if (failure instanceof RelloError && failure.field === 'confirmation') setError(failure.message)
      else setProblem(messageFor(failure))
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <p className="text-sm text-muted">
        Your account, posts, comments, stories, likes and bookmarks will be erased
        {IS_SHARED ? ' from RELLO' : ' from this browser'}. This cannot be undone.
        {IS_SHARED && (
          <>
            {' '}
            We keep a private copy of anything that was reported or removed, as the{' '}
            <Link href="/privacy" className="underline">
              privacy policy
            </Link>{' '}
            explains.
          </>
        )}
      </p>
      <TextField
        label={viewer.hasPassword ? 'Your password' : 'Type your username to confirm'}
        hint={viewer.hasPassword ? undefined : viewer.user.username}
        type={viewer.hasPassword ? 'password' : 'text'}
        icon={viewer.hasPassword ? Lock : AtSign}
        autoComplete={viewer.hasPassword ? 'current-password' : 'off'}
        autoCapitalize="none"
        spellCheck={false}
        value={confirmation}
        error={error}
        onChange={(event) => {
          setConfirmation(event.target.value)
          setError(undefined)
        }}
      />
      {problem && <Notice tone="error">{problem}</Notice>}
      <div className="flex justify-end gap-2">
        <Button variant="soft" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant="danger" pending={pending}>
          Delete my account
        </Button>
      </div>
    </form>
  )
}

export function PrivacySettings({ settings, viewer }: { settings: Settings; viewer: Viewer }) {
  const act = useAction()
  const toast = useToast()
  const [deleting, setDeleting] = useState(false)

  return (
    <div className="space-y-6">
      <div className="card divide-y divide-line px-4">
        {OPTIONS.map(([key, label, description]) => (
          <Switch
            key={key}
            label={label}
            description={description}
            checked={settings.privacy[key]}
            onChange={async (checked) => {
              const privacy = { ...settings.privacy, [key]: checked }
              if (await act((r) => r.updateSettings({ ...settings, privacy }))) toast('Saved.')
            }}
          />
        ))}
      </div>
      <p className="text-sm text-muted">
        Your bookmarks are always private. Posts, comments and stories are public
        {IS_SHARED ? '.' : ' to whoever uses RELLO in this browser.'}
      </p>

      <MyReports />

      <section aria-labelledby="delete-title">
        <h2 id="delete-title" className="mb-2 text-lg font-bold">
          Delete account
        </h2>
        {viewer.isDemo ? (
          <Notice>The shared demo account cannot be deleted.</Notice>
        ) : (
          <Button variant="outline" className="border-danger text-danger-ink" onClick={() => setDeleting(true)}>
            Delete my account
          </Button>
        )}
      </section>

      <Dialog open={deleting} onClose={() => setDeleting(false)} title="Delete your account?">
        <DeleteAccount viewer={viewer} onClose={() => setDeleting(false)} />
      </Dialog>
    </div>
  )
}
