import type { Metadata } from 'next'
import { MyProfileScreen } from '@/features/profile/MyProfileScreen'

export const metadata: Metadata = { title: 'Profile' }

export default function Page() {
  return <MyProfileScreen />
}
