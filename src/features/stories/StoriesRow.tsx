'use client'

import { Plus } from 'lucide-react'
import Link from 'next/link'
import { Avatar } from '@/components/ui/Media'
import { useQuery, useViewer } from '@/data/hooks'
import type { StoryGroup } from '@/data/types'
import { cn } from '@/lib/cn'
import { shortAge } from '@/lib/time'

export const storyHref = (userId: string) => `/stories/${encodeURIComponent(userId)}`

/** The ring says whether there is anything you have not watched. */
export const ringClass = (group: StoryGroup) =>
  cn('rounded-full border-[2.5px] p-0.5', group.allSeen ? 'border-line' : 'border-violet')

export const firstName = (name: string) => name.split(/\s+/)[0] ?? name

export function StoriesRow() {
  const viewer = useViewer().data
  const groups = useQuery('stories', (r) => r.listStoryGroups())
  const itemClass = 'relative flex w-18 shrink-0 flex-col items-center gap-1 text-center text-xs font-semibold'

  return (
    <section aria-label="Stories">
      <ul className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 py-1">
        <li>
          <Link href="/stories/new" className={itemClass}>
            <span className="relative rounded-full border-[2.5px] border-dashed border-ink/40 p-0.5">
              {viewer ? (
                <Avatar user={viewer.user} size="lg" />
              ) : (
                <span className="block size-15 rounded-full bg-lavender-soft" />
              )}
              <span className="absolute -right-0.5 -bottom-0.5 flex size-6 items-center justify-center rounded-full border-2 border-cream bg-ink text-white">
                <Plus className="size-4" aria-hidden="true" />
              </span>
            </span>
            <span className="w-full truncate">Add story</span>
          </Link>
        </li>
        {groups.loading
          ? Array.from({ length: 4 }, (_, index) => (
              <li key={index} aria-hidden="true">
                <span className="mx-1.5 block size-16 animate-pulse rounded-full bg-line" />
              </li>
            ))
          : groups.data?.map((group) => {
              const name = group.author.id === viewer?.user.id ? 'You' : firstName(group.author.displayName)
              return (
                <li key={group.author.id}>
                  <Link href={storyHref(group.author.id)} className={itemClass}>
                    <span className={ringClass(group)}>
                      <Avatar user={group.author} size="lg" />
                    </span>
                    <span className="w-full truncate">
                      {name}
                      <span className="block font-normal text-muted">{shortAge(group.latestAt)}</span>
                    </span>
                    <span className="sr-only">{group.allSeen ? 'story, watched' : 'story, new'}</span>
                  </Link>
                </li>
              )
            })}
      </ul>
      {groups.error && (
        <p role="alert" className="text-sm text-danger">
          Stories did not load.{' '}
          <button type="button" onClick={groups.reload} className="underline">
            Try again
          </button>
        </p>
      )}
    </section>
  )
}
