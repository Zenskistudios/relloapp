import type { Metadata, Viewport } from 'next'
import { Suspense } from 'react'
import { StoryFromAddress } from '@/features/routing/FromAddress'

export const metadata: Metadata = { title: 'Story' }
export const viewport: Viewport = { themeColor: '#171717' }

export default function Page() {
  return (
    <Suspense fallback={<div className="fixed inset-0 bg-black" />}>
      <StoryFromAddress />
    </Suspense>
  )
}
