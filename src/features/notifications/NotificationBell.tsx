'use client'

import { Bell } from 'lucide-react'
import Link from 'next/link'
import { useQuery } from '@/data/hooks'

export function useUnreadCount() {
  const query = useQuery('notifications', (repository) => repository.listNotifications())
  return query.data?.filter((n) => n.unread).length ?? 0
}

export function NotificationBell() {
  const unread = useUnreadCount()
  return (
    <Link
      href="/notifications"
      className="relative inline-flex size-11 items-center justify-center rounded-full hover:bg-black/5"
      aria-label={unread ? `Notifications, ${unread} new` : 'Notifications'}
    >
      <Bell className="size-6" aria-hidden="true" />
      {unread > 0 && (
        <span
          className="absolute top-1.5 right-1.5 size-2.5 rounded-full border-2 border-cream bg-danger"
          aria-hidden="true"
        />
      )}
    </Link>
  )
}
