import type { Metadata } from 'next'
import { Suspense } from 'react'
import { Loading } from '@/components/ui/States'
import { AuthScreen } from '@/features/auth/AuthScreen'
import { SignUpForm } from '@/features/auth/SignUpForm'

export const metadata: Metadata = { title: 'Join RELLO' }

export default function Page() {
  return (
    <AuthScreen title="Join our community today">
      <Suspense fallback={<Loading />}>
        <SignUpForm />
      </Suspense>
    </AuthScreen>
  )
}
