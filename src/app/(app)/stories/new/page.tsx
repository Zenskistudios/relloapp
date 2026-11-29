import type { Metadata } from 'next'
import { StoryComposer } from '@/features/stories/StoryComposer'

export const metadata: Metadata = { title: 'New story' }

export default function Page() {
  return <StoryComposer />
}
