import type { Metadata } from 'next'
import { Suspense } from 'react'
import { Loading } from '@/components/ui/States'
import { ExploreScreen } from '@/features/explore/ExploreScreen'

export const metadata: Metadata = { title: 'Explore' }

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <ExploreScreen />
    </Suspense>
  )
}
