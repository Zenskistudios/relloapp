'use client'

import { MapPin, SearchX } from 'lucide-react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useDeferredValue, useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { CategoryChips, CategoryPill } from '@/components/ui/Category'
import { LocationSelect } from '@/components/ui/Field'
import { UseMyLocation } from '@/components/ui/UseMyLocation'
import { Media } from '@/components/ui/Media'
import { SearchBar } from '@/components/ui/SearchBar'
import { EmptyState, ErrorState, Loading } from '@/components/ui/States'
import { useQuery } from '@/data/hooks'
import type { PostView } from '@/data/types'
import { setParams, useCategoryParam } from '@/features/posts/useCategoryParam'
import { PersonRow } from '@/features/profile/PersonRow'
import { CATEGORIES } from '@/lib/categories'
import { cn } from '@/lib/cn'
import { ALL_LOCATIONS, LOCATION_GROUPS, shortLocation } from '@/lib/locations'
import { postHref } from '@/lib/navigation'
import { fold } from '@/lib/search'
import { timeAgo } from '@/lib/time'

/** A compact result: picture on top, then headline, writer and place. */
function ResultCard({ post }: { post: PostView }) {
  return (
    <article className="card relative overflow-hidden focus-within:border-violet">
      {post.media?.kind === 'image' && (
        <Media media={post.media} showCredit={false} className="aspect-[5/2] w-full rounded-none" />
      )}
      <div className="p-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-bold">
              {/* The link's after-element makes the whole card clickable. */}
              <Link href={postHref(post.id)} className="after:absolute after:inset-0">
                {post.headline || post.body}
              </Link>
            </h3>
            <p className="mt-0.5 line-clamp-2 text-sm">{post.headline && post.body}</p>
          </div>
          <CategoryPill id={post.category} />
        </div>
        <p className="mt-2 text-sm text-muted">
          {post.author.displayName}
          {post.location && ` • ${shortLocation(post.location)}`} • {timeAgo(post.createdAt)}
          {post.media?.kind === 'video' && ' • Video'}
          {post.author.isSample && ' • Sample'}
        </p>
      </div>
    </article>
  )
}

/** Places whose name contains what was typed. */
function matchingPlaces(query: string) {
  const text = fold(query.trim())
  if (text.length < 2) return []
  const states = LOCATION_GROUPS.map((g) => g.state)
  return [...states, ...ALL_LOCATIONS].filter((place) => fold(place).startsWith(text)).slice(0, 5)
}

export function ExploreScreen() {
  const params = useSearchParams()
  const [category, setCategory] = useCategoryParam()
  const location = params.get('location')
  const urlQuery = params.get('q') ?? ''

  const [query, setQuery] = useState(urlQuery)
  const [seen, setSeen] = useState(urlQuery)
  // Follow the address when it changes from outside, such as a link to a new search.
  if (urlQuery !== seen) {
    setSeen(urlQuery)
    setQuery(urlQuery)
  }
  const changeQuery = (value: string) => {
    setQuery(value)
    setSeen(value)
    setParams({ q: value || null })
  }

  const search = useDeferredValue(query.trim())
  const posts = useQuery(`posts:explore:${category}:${location}:${search}`, (r) =>
    r.listPosts({ category, location, query: search }),
  )
  const people = useQuery(`people:${search}`, (r) => r.searchPeople(search))
  const places = matchingPlaces(search)
  const filtered = Boolean(category || location || search)

  const clear = () => {
    setQuery('')
    setSeen('')
    setParams({ q: null, category: null, location: null })
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Explore" />
      <form role="search" onSubmit={(event) => event.preventDefault()}>
        <SearchBar
          label="Search posts, people and places"
          placeholder="Search posts, people, places..."
          value={query}
          onValueChange={changeQuery}
        />
      </form>
      <CategoryChips
        value={category}
        onChange={setCategory}
        activeClass="border-violet bg-lavender"
      />
      <LocationSelect
        label="Location"
        hideLabel
        includeStates
        emptyLabel="All locations"
        value={location}
        onChange={(value) => setParams({ location: value })}
      />
      <UseMyLocation onFound={(value) => setParams({ location: value })} />

      {!filtered && (
        <section aria-labelledby="browse-title">
          <h2 id="browse-title" className="mb-3 text-lg font-bold">
            Browse by category
          </h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {CATEGORIES.map(({ id, label, description, icon: Icon, fill }) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => setCategory(id)}
                  className={cn(
                    'flex h-full min-h-32 w-full flex-col items-start justify-between gap-3 rounded-card border-2 border-transparent p-4 text-left transition hover:border-ink hover:shadow-pop',
                    fill,
                  )}
                >
                  <Icon className="size-8" aria-hidden="true" />
                  <span>
                    <span className="block font-display text-lg leading-tight font-bold">{label}</span>
                    <span className="mt-0.5 block text-xs">{description}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {places.length > 0 && (
        <section aria-labelledby="places-title">
          <h2 id="places-title" className="mb-2 text-lg font-bold">
            Places
          </h2>
          <ul className="flex flex-wrap gap-2">
            {places.map((place) => (
              <li key={place}>
                <Button
                  variant="soft"
                  onClick={() => {
                    setQuery('')
                    setSeen('')
                    setParams({ q: null, location: place })
                  }}
                >
                  <MapPin className="size-4" aria-hidden="true" />
                  {place.includes(',') ? place : `All of ${place}`}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {people.data && people.data.length > 0 && (
        <section aria-labelledby="people-title">
          <h2 id="people-title" className="mb-2 text-lg font-bold">
            People
          </h2>
          <ul className="space-y-2">
            {people.data.slice(0, 5).map((person) => (
              <li key={person.id}>
                <PersonRow person={person} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="results-title" className="space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="results-title" className="text-lg font-bold" aria-live="polite">
            {filtered ? 'Search results' : 'Latest posts'}
            {posts.data && ` (${posts.data.length})`}
          </h2>
          <span className="text-sm text-muted">Newest first</span>
        </div>
        {filtered && (
          <Button variant="ghost" onClick={clear} className="-mt-2 -ml-4 underline">
            Clear search and filters
          </Button>
        )}
        {posts.loading ? (
          <Loading label="Searching" rows={2} />
        ) : posts.error ? (
          <ErrorState error={posts.error} retry={posts.reload} />
        ) : posts.data?.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No posts found"
            action={<Button onClick={clear}>Clear filters</Button>}
          >
            Try other words, another category or a wider area.
          </EmptyState>
        ) : (
          <ul className="space-y-3">
            {posts.data?.map((post) => (
              <li key={post.id}>
                <ResultCard post={post} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
