import type { Metadata } from 'next'
import { Suspense } from 'react'
import { Loading } from '@/components/ui/States'
import { ProfileFromAddress } from '@/features/routing/FromAddress'

export const metadata: Metadata = { title: 'Profile' }

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <ProfileFromAddress />
    </Suspense>
  )
}
