import type { Metadata } from 'next'
import { Suspense } from 'react'
import { Loading } from '@/components/ui/States'
import { PostFromAddress } from '@/features/routing/FromAddress'

export const metadata: Metadata = { title: 'Post' }

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <PostFromAddress />
    </Suspense>
  )
}
