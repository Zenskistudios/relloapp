import type { Metadata } from 'next'
import { Suspense } from 'react'
import { Loading } from '@/components/ui/States'
import { EditFromAddress } from '@/features/routing/FromAddress'

export const metadata: Metadata = { title: 'Edit post' }

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <EditFromAddress />
    </Suspense>
  )
}
