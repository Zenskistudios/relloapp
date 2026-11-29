import type { Metadata, Viewport } from 'next'
import { Suspense } from 'react'
import { StoryViewer } from '@/features/stories/StoryViewer'

export const metadata: Metadata = { title: 'Story' }
export const viewport: Viewport = { themeColor: '#171717' }

export default async function Page({ params }: PageProps<'/stories/[userId]'>) {
  const { userId } = await params
  return (
    <Suspense fallback={<div className="fixed inset-0 bg-black" />}>
      <StoryViewer key={userId} userId={decodeURIComponent(userId)} />
    </Suspense>
  )
}
