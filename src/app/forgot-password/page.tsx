import type { Metadata } from 'next'
import { AuthScreen } from '@/features/auth/AuthScreen'
import { ForgotPasswordForm } from '@/features/auth/ForgotPasswordForm'

export const metadata: Metadata = { title: 'Reset your password', robots: { index: false } }

export default function Page() {
  return (
    <AuthScreen title="Reset your password">
      <ForgotPasswordForm />
    </AuthScreen>
  )
}
