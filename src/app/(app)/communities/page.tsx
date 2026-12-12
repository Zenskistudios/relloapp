import type { Metadata } from 'next'
import { CommunitiesScreen } from '@/features/communities/CommunitiesScreen'

export const metadata: Metadata = { title: 'Communities' }

export default function Page() {
  return <CommunitiesScreen />
}
