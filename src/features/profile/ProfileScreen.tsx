'use client'

import { Bookmark, CalendarDays, FileText, MapPin, Settings, UserRoundX } from 'lucide-react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useId, type KeyboardEvent } from 'react'
import { BackButton } from '@/components/layout/history'
import { ButtonLink } from '@/components/ui/Button'
import { Avatar, Media } from '@/components/ui/Media'
import { EmptyState, ErrorState, Loading } from '@/components/ui/States'
import { useQuery } from '@/data/hooks'
import type { Profile } from '@/data/types'
import { PostCard } from '@/features/posts/PostCard'
import { PostList } from '@/features/posts/PostList'
import { setParams } from '@/features/posts/useCategoryParam'
import { storyHref } from '@/features/stories/StoriesRow'
import { IS_SHARED } from '@/lib/backend'
import { cn } from '@/lib/cn'
import { formatMonthYear } from '@/lib/time'

type Tab = 'posts' | 'bookmarks' | 'about'
const TAB_LABELS: Record<Tab, string> = { posts: 'Posts', bookmarks: 'Bookmarks', about: 'About' }

function Posts({ profile }: { profile: Profile }) {
  const feed = useQuery(`profile-feed:${profile.id}`, (r) => r.listProfileFeed(profile.id))

  if (feed.loading) return <Loading label="Loading posts" rows={2} />
  if (feed.error) return <ErrorState error={feed.error} retry={feed.reload} />
  if (!feed.data?.length) {
    return (
      <EmptyState
        icon={FileText}
        title="No posts yet"
        action={profile.isViewer ? <ButtonLink href="/create">Write your first post</ButtonLink> : undefined}
      >
        {profile.isViewer
          ? 'What you publish and repost will show here.'
          : `${profile.displayName} has not posted anything.`}
      </EmptyState>
    )
  }
  return (
    <ul className="space-y-4">
      {feed.data.map(({ post, repostedAt }) => (
        <li key={`${post.id}:${repostedAt ?? ''}`}>
          <PostCard
            post={post}
            repostedBy={repostedAt ? (profile.isViewer ? 'You' : profile.displayName) : undefined}
          />
        </li>
      ))}
    </ul>
  )
}

function Saved() {
  const posts = useQuery('posts:saved', (r) => r.listPosts({ bookmarkedOnly: true }))
  return (
    <PostList
      posts={posts}
      empty={
        <EmptyState icon={Bookmark} title="No bookmarks yet" action={<ButtonLink href="/home">Browse posts</ButtonLink>}>
          Tap the bookmark on a post to save it. Only you can see your bookmarks.
        </EmptyState>
      }
    />
  )
}

function About({ profile }: { profile: Profile }) {
  const rows: Array<[string, string]> = [
    ['Bio', profile.bio || 'No bio yet.'],
    ['Location', profile.location ?? 'Not shared'],
    ['Joined', formatMonthYear(profile.joinedAt)],
    ['Posts', String(profile.postCount)],
  ]
  return (
    <dl className="card divide-y divide-line px-4">
      {rows.map(([term, value]) => (
        <div key={term} className="py-3">
          <dt className="text-sm font-semibold text-muted">{term}</dt>
          <dd className="whitespace-pre-line">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function ProfileTabs({ profile }: { profile: Profile }) {
  const id = useId()
  const tabs: Tab[] = profile.isViewer ? ['posts', 'bookmarks', 'about'] : ['posts', 'about']
  const wanted = useSearchParams().get('tab') as Tab | null
  const active = wanted && tabs.includes(wanted) ? wanted : 'posts'
  const select = (tab: Tab) => setParams({ tab: tab === 'posts' ? null : tab })

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    event.preventDefault()
    const next = tabs[(tabs.indexOf(active) + step + tabs.length) % tabs.length]!
    select(next)
    document.getElementById(`${id}-${next}`)?.focus()
  }

  return (
    <>
      <div role="tablist" aria-label="Profile sections" onKeyDown={onKeyDown} className="mb-4 flex border-b border-line">
        {tabs.map((tab) => (
          <button
            key={tab}
            id={`${id}-${tab}`}
            type="button"
            role="tab"
            aria-selected={active === tab}
            aria-controls={`${id}-panel`}
            tabIndex={active === tab ? 0 : -1}
            onClick={() => select(tab)}
            className={cn(
              '-mb-px min-h-12 flex-1 border-b-[3px] text-sm font-bold',
              active === tab ? 'border-violet' : 'border-transparent text-muted',
            )}
          >
            {TAB_LABELS[tab]}
          </button>
        ))}
      </div>
      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${active}`}>
        {active === 'posts' && <Posts profile={profile} />}
        {active === 'bookmarks' && <Saved />}
        {active === 'about' && <About profile={profile} />}
      </div>
    </>
  )
}

export function ProfileScreen({ username }: { username: string }) {
  const profile = useQuery(`profile:${username}`, (r) => r.getProfile(username))
  const stories = useQuery('stories', (r) => r.listStoryGroups())

  if (profile.loading) return <div className="pt-4"><Loading label="Loading profile" /></div>
  if (profile.error) return <div className="pt-4"><ErrorState error={profile.error} retry={profile.reload} /></div>
  const person = profile.data
  if (!person) {
    return (
      <div className="space-y-3 pt-3">
        <BackButton />
        <EmptyState icon={UserRoundX} title="No one by that name" action={<ButtonLink href="/explore">Search RELLO</ButtonLink>}>
          The username @{username} is not in use.
          {!IS_SHARED && ' Accounts made in this preview exist only in the browser where they were made.'}
        </EmptyState>
      </div>
    )
  }

  const hasStory = stories.data?.some((g) => g.author.id === person.id)

  return (
    <>
      <div className="relative -mx-4 lg:mx-0 lg:pt-5">
        {person.cover ? (
          <Media media={person.cover} className="aspect-[3/1] w-full rounded-none lg:rounded-card" />
        ) : (
          <div className="relative aspect-[3/1] w-full overflow-hidden bg-lavender lg:rounded-card" aria-hidden="true">
            <span className="absolute -top-10 right-6 size-32 rounded-full bg-butter" />
            <span className="absolute -bottom-16 left-1/3 size-36 rounded-full bg-coral" />
          </div>
        )}
        <BackButton className="absolute top-3 left-3 bg-cream shadow-card hover:bg-white lg:top-8" />
        {person.isViewer && (
          <Link
            href="/settings"
            aria-label="Settings"
            className="absolute top-3 right-3 flex size-11 items-center justify-center rounded-full bg-cream shadow-card lg:top-8"
          >
            <Settings className="size-5" aria-hidden="true" />
          </Link>
        )}
      </div>

      <div className="relative z-10 flex items-end justify-between gap-3">
        <div className="-mt-12">
          {hasStory ? (
            <Link href={storyHref(person.id)} className="block rounded-full border-[3px] border-violet bg-cream p-0.5">
              <Avatar user={person} size="xl" />
              <span className="sr-only">Watch {person.displayName}’s story</span>
            </Link>
          ) : (
            <span className="block rounded-full border-4 border-cream">
              <Avatar user={person} size="xl" />
            </span>
          )}
        </div>
        {person.isViewer && (
          <ButtonLink href="/settings/profile" variant="outline" className="mt-3 rounded-full">
            Edit profile
          </ButtonLink>
        )}
      </div>

      <div className="mt-2 mb-4">
        <h1 className="text-2xl font-bold">{person.displayName}</h1>
        <p className="text-muted">@{person.username}</p>
        {person.isSample && (
          <p className="mt-2 inline-block rounded-full bg-butter px-3 py-1 text-xs font-bold">
            Sample profile — not a real person
          </p>
        )}
        {person.bio && <p className="mt-2 whitespace-pre-line">{person.bio}</p>}
        <ul className="mt-2 space-y-1 text-sm text-muted">
          {person.location && (
            <li className="flex items-center gap-1.5">
              <MapPin className="size-4" aria-hidden="true" />
              {person.location}
            </li>
          )}
          <li className="flex items-center gap-1.5">
            <CalendarDays className="size-4" aria-hidden="true" />
            Joined {formatMonthYear(person.joinedAt)}
          </li>
        </ul>
      </div>

      <ProfileTabs key={person.id} profile={person} />
    </>
  )
}
