'use client'

import { Bookmark, Search, SearchX } from 'lucide-react'
import { useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { ButtonLink, IconButton } from '@/components/ui/Button'
import { SearchBar } from '@/components/ui/SearchBar'
import { EmptyState } from '@/components/ui/States'
import { useQuery } from '@/data/hooks'
import { RequireAccount } from '@/features/auth/RequireAccount'
import { PostList } from '@/features/posts/PostList'

function Saved() {
  const [searching, setSearching] = useState(false)
  const [query, setQuery] = useState('')
  const posts = useQuery(`posts:bookmarks:${query}`, (r) =>
    r.listPosts({ bookmarkedOnly: true, query }),
  )

  return (
    <>
      <PageHeader
        title="Bookmarks"
        subtitle="Your saved posts"
        actions={
          <IconButton
            label={searching ? 'Close search' : 'Search bookmarks'}
            aria-expanded={searching}
            onClick={() => {
              setSearching((value) => !value)
              setQuery('')
            }}
          >
            <Search className="size-6" />
          </IconButton>
        }
      />
      {searching && (
        <div role="search" className="mb-4">
          <SearchBar
            autoFocus
            label="Search your bookmarks"
            placeholder="Search your bookmarks"
            value={query}
            onValueChange={setQuery}
          />
        </div>
      )}
      <PostList
        posts={posts}
        empty={
          query ? (
            <EmptyState icon={SearchX} title="No saved post matches">
              Try other words.
            </EmptyState>
          ) : (
            <EmptyState
              icon={Bookmark}
              title="No bookmarks yet"
              action={<ButtonLink href="/home">Browse posts</ButtonLink>}
            >
              Tap the bookmark on a post to save it. Only you can see your bookmarks.
            </EmptyState>
          )
        }
      />
    </>
  )
}

export function BookmarksScreen() {
  return (
    <RequireAccount reason="see your bookmarks">
      {(viewer) => <Saved key={viewer.user.id} />}
    </RequireAccount>
  )
}
