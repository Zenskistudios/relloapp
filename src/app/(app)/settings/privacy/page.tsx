import type { Metadata } from 'next'
import { PrivacyScreen } from '@/features/settings/screens'

export const metadata: Metadata = { title: 'Privacy settings' }

export default function Page() {
  return <PrivacyScreen />
}
