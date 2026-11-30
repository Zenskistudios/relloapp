import type { Metadata } from 'next'
import { AuthCallback } from '@/features/auth/AuthCallback'
import { AuthScreen } from '@/features/auth/AuthScreen'

export const metadata: Metadata = { title: 'Signing you in', robots: { index: false } }

export default function Page() {
  return (
    <AuthScreen title="Signing you in">
      <AuthCallback />
    </AuthScreen>
  )
}
