import type { Metadata } from 'next'
import { Suspense } from 'react'
import { Loading } from '@/components/ui/States'
import { ProfileScreen } from '@/features/profile/ProfileScreen'

export async function generateMetadata({ params }: PageProps<'/u/[username]'>): Promise<Metadata> {
  const { username } = await params
  return { title: `@${decodeURIComponent(username)}` }
}

export default async function Page({ params }: PageProps<'/u/[username]'>) {
  const { username } = await params
  return (
    <Suspense fallback={<Loading />}>
      <ProfileScreen key={username} username={decodeURIComponent(username)} />
    </Suspense>
  )
}
