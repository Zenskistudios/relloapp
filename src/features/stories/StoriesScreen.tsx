'use client'

import { CircleDashed, Plus, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { ButtonLink, IconButton } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/Dialog'
import { Avatar } from '@/components/ui/Media'
import { EmptyState, ErrorState, Loading } from '@/components/ui/States'
import { useQuery, useRepository } from '@/data/hooks'
import { categoryOf } from '@/lib/categories'
import { expiresIn, timeAgo } from '@/lib/time'
import { storyHref } from '@/lib/navigation'
import { ringClass } from './StoriesRow'

export function StoriesScreen() {
  const repository = useRepository()
  const groups = useQuery('stories', (r) => r.listStoryGroups())
  const [deleting, setDeleting] = useState<string | null>(null)

  const mine = groups.data?.find((g) => g.stories[0]?.isAuthor)
  const others = groups.data?.filter((g) => g !== mine) ?? []

  return (
    <div className="space-y-5">
      <PageHeader
        title="Stories"
        subtitle="Short updates that disappear after 24 hours."
        actions={
          <ButtonLink href="/stories/new" variant="lavender">
            <Plus className="size-4" aria-hidden="true" />
            Add story
          </ButtonLink>
        }
      />

      {groups.loading ? (
        <Loading label="Loading stories" />
      ) : groups.error ? (
        <ErrorState error={groups.error} retry={groups.reload} />
      ) : groups.data?.length === 0 ? (
        <EmptyState
          icon={CircleDashed}
          title="No stories right now"
          action={<ButtonLink href="/stories/new">Add the first one</ButtonLink>}
        >
          Stories are removed 24 hours after they are shared.
        </EmptyState>
      ) : (
        <>
          {mine && (
            <section aria-labelledby="your-stories">
              <h2 id="your-stories" className="mb-2 text-lg font-bold">
                Your stories
              </h2>
              <ul className="card divide-y divide-line px-3.5">
                {mine.stories.map((story, index) => (
                  <li key={story.id} className="flex items-center gap-3 py-2.5">
                    <Link
                      href={`${storyHref(mine.author.id)}&story=${encodeURIComponent(story.id)}`}
                      className="flex min-h-11 min-w-0 flex-1 items-center gap-3"
                    >
                      <span
                        className={`flex size-11 shrink-0 items-center justify-center rounded-xl font-bold ${categoryOf(story.category).fill}`}
                        aria-hidden="true"
                      >
                        {index + 1}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">
                          {story.text || (story.media?.kind === 'video' ? 'Video' : 'Photo')}
                        </span>
                        <span className="block text-sm text-muted">
                          {timeAgo(story.createdAt)} • {expiresIn(story.expiresAt)}
                        </span>
                      </span>
                    </Link>
                    <IconButton label={`Delete story ${index + 1}`} onClick={() => setDeleting(story.id)}>
                      <Trash2 className="size-5" />
                    </IconButton>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {others.length > 0 && (
            <section aria-labelledby="community-stories">
              <h2 id="community-stories" className="mb-2 text-lg font-bold">
                From your community
              </h2>
              <ul className="space-y-2">
                {others.map((group) => {
                  const latest = group.stories[group.stories.length - 1]!
                  return (
                    <li key={group.author.id}>
                      <Link href={storyHref(group.author.id)} className="card flex items-center gap-3 p-3">
                        <span className={ringClass(group)}>
                          <Avatar user={group.author} size="lg" />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-bold">{group.author.displayName}</span>
                          <span className="block truncate text-sm">{latest.text}</span>
                          <span className="block text-sm text-muted">
                            {group.stories.length} {group.stories.length === 1 ? 'story' : 'stories'} •{' '}
                            {timeAgo(group.latestAt)} • {group.allSeen ? 'Watched' : 'New'}
                            {group.author.isSample && ' • Sample'}
                          </span>
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
        </>
      )}

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="Delete this story?"
        confirmLabel="Delete story"
        onConfirm={() => repository!.deleteStory(deleting!)}
      >
        This cannot be undone.
      </ConfirmDialog>
    </div>
  )
}
