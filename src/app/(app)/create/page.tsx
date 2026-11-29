import type { Metadata } from 'next'
import { CreateScreen } from '@/features/posts/CreateScreen'

export const metadata: Metadata = { title: 'Create post' }

export default function Page() {
  return <CreateScreen />
}
