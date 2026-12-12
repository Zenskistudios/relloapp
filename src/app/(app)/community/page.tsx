import type { Metadata } from 'next'
import { Suspense } from 'react'
import { Loading } from '@/components/ui/States'
import { CommunityFromAddress } from '@/features/routing/FromAddress'

export const metadata: Metadata = { title: 'Community' }

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <CommunityFromAddress />
    </Suspense>
  )
}
