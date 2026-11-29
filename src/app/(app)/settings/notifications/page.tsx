import type { Metadata } from 'next'
import { NotificationPreferencesScreen } from '@/features/settings/screens'

export const metadata: Metadata = { title: 'Notification preferences' }

export default function Page() {
  return <NotificationPreferencesScreen />
}
