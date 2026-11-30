import type { Metadata } from 'next'
import { AuthScreen } from '@/features/auth/AuthScreen'
import { ResetPasswordForm } from '@/features/auth/ResetPasswordForm'

export const metadata: Metadata = { title: 'Choose a new password', robots: { index: false } }

export default function Page() {
  return (
    <AuthScreen title="Choose a new password">
      <ResetPasswordForm />
    </AuthScreen>
  )
}
