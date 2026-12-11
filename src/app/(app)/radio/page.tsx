import type { Metadata } from 'next'
import { RadioScreen } from '@/features/radio/RadioScreen'

export const metadata: Metadata = { title: 'Live radio' }

export default function Page() {
  return <RadioScreen />
}
