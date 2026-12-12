'use client'

import { Check, Plus, Users } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, ButtonLink } from '@/components/ui/Button'
import { EmptyState, ErrorState } from '@/components/ui/States'
import { useQuery, useViewer } from '@/data/hooks'
import { useT } from '@/lib/i18n'
import { useAction } from '@/features/auth/useAction'
import { PostList } from '@/features/posts/PostList'
import { isKnownLocation, shortLocation } from '@/lib/locations'

/** One area's page: its posts, how many people joined, and a Join button. */
export function CommunityScreen({ area }: { area: string }) {
  const act = useAction()
  const t = useT()
  const viewer = useViewer()
  const known = isKnownLocation(area)
  const info = useQuery(`area:${area}`, (r) => r.getArea(area))
  const posts = useQuery(`posts:area:${area}`, (r) => r.listPosts({ location: area }))

  if (!known) {
    return (
      <>
        <PageHeader title="Community" back="/communities" />
        <EmptyState icon={Users} title="We do not know that area">
          Pick one from the list.
          <div className="mt-3">
            <ButtonLink href="/communities">See all areas</ButtonLink>
          </div>
        </EmptyState>
      </>
    )
  }

  const joined = info.data?.joined ?? false
  const members = info.data?.members ?? 0
  const signedIn = Boolean(viewer.data)

  return (
    <div className="space-y-4">
      <PageHeader
        title={shortLocation(area)}
        subtitle={area}
        back="/communities"
      />
      <div className="card flex items-center justify-between gap-3 p-4">
        <p className="flex items-center gap-2 font-semibold">
          <Users className="size-5" aria-hidden="true" />
          {info.loading ? 'Counting…' : `${members} ${members === 1 ? 'member' : 'members'}`}
        </p>
        {info.error ? null : joined ? (
          <Button variant="outline" onClick={() => act((r) => r.leaveArea(area))}>
            <Check className="size-4" aria-hidden="true" />
            {t('Joined')}
          </Button>
        ) : (
          <Button variant="lavender" onClick={() => act((r) => r.joinArea(area))}>
            <Plus className="size-4" aria-hidden="true" />
            {t('Join')}
          </Button>
        )}
      </div>
      {!signedIn && !viewer.loading && (
        <p className="text-sm text-muted">Sign in to join this community.</p>
      )}
      {info.error && <ErrorState error={info.error} retry={info.reload} />}

      <section aria-label={`Posts from ${shortLocation(area)}`} className="space-y-3">
        <h2 className="text-lg font-bold">Posts from {shortLocation(area)}</h2>
        <PostList
          posts={posts}
          empty={
            <EmptyState
              icon={Users}
              title="Nothing here yet"
              action={<ButtonLink href="/create">Write the first post</ButtonLink>}
            >
              No posts from {shortLocation(area)} yet. Be the first.
            </EmptyState>
          }
        />
      </section>
    </div>
  )
}

