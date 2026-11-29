import type { Metadata } from 'next'
import { Suspense } from 'react'
import { Loading } from '@/components/ui/States'
import { HomeScreen } from '@/features/posts/HomeScreen'

export const metadata: Metadata = { title: 'Home' }

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <HomeScreen />
    </Suspense>
  )
}
