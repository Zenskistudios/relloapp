import type { Metadata } from 'next'
import { EditProfileScreen } from '@/features/settings/screens'

export const metadata: Metadata = { title: 'Edit profile' }

export default function Page() {
  return <EditProfileScreen />
}
