import type { Metadata } from 'next'
import { PasswordScreen } from '@/features/settings/screens'

export const metadata: Metadata = { title: 'Change password' }

export default function Page() {
  return <PasswordScreen />
}
