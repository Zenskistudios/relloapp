'use client'

import { Bell, Heart, MessageCircle, Repeat2 } from 'lucide-react'
import Link from 'next/link'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Avatar } from '@/components/ui/Media'
import { EmptyState, ErrorState, Loading } from '@/components/ui/States'
import { useQuery } from '@/data/hooks'
import type { NotificationType } from '@/data/types'
import { RequireAccount } from '@/features/auth/RequireAccount'
import { useAction } from '@/features/auth/useAction'
import { cn } from '@/lib/cn'
import { postHref } from '@/lib/navigation'
import { timeAgo } from '@/lib/time'

const KINDS: Record<NotificationType, { text: string; icon: typeof Heart; fill: string }> = {
  like: { text: 'liked your post', icon: Heart, fill: 'bg-coral' },
  comment: { text: 'commented on your post', icon: MessageCircle, fill: 'bg-sky' },
  repost: { text: 'reposted your post', icon: Repeat2, fill: 'bg-leaf' },
}

function Feed() {
  const act = useAction()
  const list = useQuery('notifications', (r) => r.listNotifications())
  const unread = list.data?.some((n) => n.unread)

  return (
    <>
      <PageHeader
        title="Notifications"
        back="/home"
        actions={
          unread ? (
            <Button variant="soft" onClick={() => act((r) => r.markNotificationsRead())}>
              Mark all read
            </Button>
          ) : undefined
        }
      />
      {list.loading ? (
        <Loading label="Loading notifications" />
      ) : list.error ? (
        <ErrorState error={list.error} retry={list.reload} />
      ) : list.data?.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="Nothing new"
          action={
            <ButtonLink href="/settings/notifications" variant="outline">
              Notification preferences
            </ButtonLink>
          }
        >
          Likes, comments and reposts on your posts will show here.
        </EmptyState>
      ) : (
        <ul className="space-y-2">
          {list.data?.map((item) => {
            const { text, icon: Icon, fill } = KINDS[item.type]
            return (
              <li key={item.id}>
                <Link
                  href={`${postHref(item.postId)}${item.type === 'comment' ? '#comments' : ''}`}
                  className={cn('card flex items-center gap-3 p-3.5', item.unread && 'border-violet bg-lavender-soft')}
                >
                  <span className="relative">
                    <Avatar user={item.actor} />
                    <span className={cn('absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full border border-white', fill)}>
                      <Icon className="size-3" aria-hidden="true" />
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block">
                      <strong>{item.actor.displayName}</strong> {text}
                    </span>
                    <span className="block truncate text-sm text-muted">{item.postSummary}</span>
                    <span className="block text-xs text-muted">
                      {timeAgo(item.createdAt)}
                      {item.actor.isSample && ' • Sample'}
                      {item.unread && <strong className="text-violet-dark"> • New</strong>}
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}

export function NotificationsScreen() {
  return (
    <RequireAccount reason="see your notifications">
      {(viewer) => <Feed key={viewer.user.id} />}
    </RequireAccount>
  )
}
