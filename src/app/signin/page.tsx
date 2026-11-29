import type { Metadata } from 'next'
import { Suspense } from 'react'
import { Loading } from '@/components/ui/States'
import { AuthScreen } from '@/features/auth/AuthScreen'
import { SignInForm } from '@/features/auth/SignInForm'

export const metadata: Metadata = { title: 'Sign in' }

export default function Page() {
  return (
    <AuthScreen title="Welcome back">
      <Suspense fallback={<Loading />}>
        <SignInForm />
      </Suspense>
    </AuthScreen>
  )
}
