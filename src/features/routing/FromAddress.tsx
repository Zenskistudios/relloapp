'use client'

/**
 * Screens that are about one particular thing, which they read from the address.
 * Each starts afresh when that changes. They need a <Suspense> around them.
 */
import { useSearchParams } from 'next/navigation'
import { CommunityScreen } from '@/features/communities/CommunityScreen'
import { EditScreen } from '@/features/posts/CreateScreen'
import { PostScreen } from '@/features/posts/PostScreen'
import { ProfileScreen } from '@/features/profile/ProfileScreen'
import { StoryViewer } from '@/features/stories/StoryViewer'

export function PostFromAddress() {
  const id = useSearchParams().get('id') ?? ''
  return <PostScreen key={id} id={id} />
}

export function CommunityFromAddress() {
  const name = useSearchParams().get('name') ?? ''
  return <CommunityScreen key={name} area={name} />
}

export function EditFromAddress() {
  const id = useSearchParams().get('id') ?? ''
  return <EditScreen key={id} id={id} />
}

export function ProfileFromAddress() {
  const name = useSearchParams().get('name') ?? ''
  return <ProfileScreen key={name} username={name} />
}

export function StoryFromAddress() {
  const user = useSearchParams().get('user') ?? ''
  return <StoryViewer key={user} userId={user} />
}
