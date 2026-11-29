import type { Metadata } from 'next'
import { LocationScreen } from '@/features/settings/screens'

export const metadata: Metadata = { title: 'Location settings' }

export default function Page() {
  return <LocationScreen />
}
