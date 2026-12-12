'use client'

import { Megaphone, X } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { MenuButton } from '@/components/layout/MenuButton'
import { ButtonLink, IconButton } from '@/components/ui/Button'
import { CategoryChips } from '@/components/ui/Category'
import { SearchBar } from '@/components/ui/SearchBar'
import { EmptyState } from '@/components/ui/States'
import { Wordmark } from '@/components/ui/Wordmark'
import { useQuery } from '@/data/hooks'
import { MyAreas } from '@/features/communities/MyAreas'
import { NotificationBell } from '@/features/notifications/NotificationBell'
import { InstallPrompt } from '@/features/pwa/InstallPrompt'
import { StoriesRow } from '@/features/stories/StoriesRow'
import { categoryOf } from '@/lib/categories'
import { useT } from '@/lib/i18n'
import { IS_SHARED } from '@/lib/backend'
import { useDismissed } from '@/lib/preferences'
import { useNearMe } from '@/lib/nearMe'
import { LiveLinks } from './LiveLinks'
import { NearMe } from './NearMe'
import { PostList } from './PostList'
import { useCategoryParam } from './useCategoryParam'

export function PreviewNotice() {
  const [dismissed, dismiss] = useDismissed('preview-notice')
  if (dismissed) return null
  return (
    <div className="flex items-start gap-2 rounded-xl border-[1.5px] border-butter bg-butter/45 py-1 pr-1 pl-3.5 text-sm">
      <p className="flex-1 py-2">
        <strong>Preview.</strong> The people and posts marked “Sample” are made up. Anything you add
        is saved only in this browser; no one else can see it.
      </p>
      <IconButton label="Close this notice" onClick={dismiss}>
        <X className="size-4" />
      </IconButton>
    </div>
  )
}

export function HomeScreen() {
  const router = useRouter()
  const [category, setCategory] = useCategoryParam()
  const [query, setQuery] = useState('')
  const t = useT()
  const near = useNearMe()
  const posts = useQuery(`posts:home:${category ?? ''}:${near ?? ''}`, (r) =>
    r.listPosts({ category, location: near }),
  )

  const search = (event: FormEvent) => {
    event.preventDefault()
    const text = query.trim()
    router.push(text ? `/explore?q=${encodeURIComponent(text)}` : '/explore')
  }

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between pt-3 lg:hidden">
        <Wordmark href="/home" />
        <div className="-mr-2.5 flex">
          <NotificationBell />
          <MenuButton />
        </div>
      </header>

      <form role="search" onSubmit={search} className="lg:pt-5">
        <SearchBar
          label={t('Search posts, people and places')}
          placeholder={t('Search posts, people, places...')}
          value={query}
          onValueChange={setQuery}
        />
      </form>

      <CategoryChips value={category} onChange={setCategory} />
      <MyAreas />
      <NearMe area={near} />
      <StoriesRow />
      {!IS_SHARED && <PreviewNotice />}
      <InstallPrompt />
      <LiveLinks />

      <section aria-labelledby="feed-title" className="space-y-3">
        <div>
          <h1 id="feed-title" className="text-3xl font-extrabold tracking-tight">
            {t('What’s happening?')}
          </h1>
          <p className="text-sm text-muted">
            {category
              ? `${categoryOf(category).label} posts${near ? ` in ${near}` : ''}, newest first.`
              : near
                ? `The latest from ${near}, newest first.`
                : t('The latest from your community, newest first.')}
          </p>
        </div>
        <ButtonLink href="/create" variant="lavender" size="lg" block>
          <Megaphone className="size-5" aria-hidden="true" />
          {t('+ Create a post')}
        </ButtonLink>
        <PostList
          posts={posts}
          empty={
            <EmptyState
              icon={Megaphone}
              title={t('Nothing here yet')}
              action={<ButtonLink href="/create">Write the first post</ButtonLink>}
            >
              {category ? (
                <>
                  No {categoryOf(category).label} posts.{' '}
                  <Link href="/home" className="font-semibold underline">
                    {t('Show all posts')}
                  </Link>
                </>
              ) : near ? (
                `No posts from ${near} yet. Be the first.`
              ) : (
                'Posts from your community will show here.'
              )}
            </EmptyState>
          }
        />
      </section>
    </div>
  )
}
