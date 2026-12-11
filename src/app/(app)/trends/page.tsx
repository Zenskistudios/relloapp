import type { Metadata } from 'next'
import { TrendsScreen } from '@/features/trends/TrendsScreen'

export const metadata: Metadata = { title: 'Live now' }

export default function Page() {
  return <TrendsScreen />
}
