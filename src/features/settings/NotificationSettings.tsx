'use client'

import { Switch } from '@/components/ui/Field'
import { Notice } from '@/components/ui/States'
import { useToast } from '@/components/ui/Toast'
import type { Settings } from '@/data/types'
import { useAction } from '@/features/auth/useAction'
import { IS_SHARED } from '@/lib/backend'
import { PushSetting } from './PushSetting'

const OPTIONS: Array<[keyof Settings['notifications'], string, string]> = [
  ['likes', 'Likes', 'When someone likes your post'],
  ['comments', 'Comments', 'When someone comments on your post'],
  ['reposts', 'Reposts', 'When someone reposts your post'],
]

export function NotificationSettings({ settings }: { settings: Settings }) {
  const act = useAction()
  const toast = useToast()

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">Choose what shows on your notifications screen.</p>
      <div className="card divide-y divide-line px-4">
        {OPTIONS.map(([key, label, description]) => (
          <Switch
            key={key}
            label={label}
            description={description}
            checked={settings.notifications[key]}
            onChange={async (checked) => {
              const notifications = { ...settings.notifications, [key]: checked }
              if (await act((r) => r.updateSettings({ ...settings, notifications }))) {
                toast('Saved.')
              }
            }}
          />
        ))}
      </div>
      {IS_SHARED && <PushSetting />}
      <Notice>
        Email alerts are not available yet.
        {!IS_SHARED && ' Phone alerts need the server, which is not connected.'}
      </Notice>
    </div>
  )
}
