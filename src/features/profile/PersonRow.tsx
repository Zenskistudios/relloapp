import Link from 'next/link'
import { Avatar } from '@/components/ui/Media'
import type { User } from '@/data/types'
import { profileHref } from '@/lib/navigation'

export function PersonRow({ person }: { person: User }) {
  return (
    <Link href={profileHref(person.username)} className="card flex items-center gap-3 p-3">
      <Avatar user={person} />
      <span className="min-w-0">
        <span className="block truncate font-bold">{person.displayName}</span>
        <span className="block truncate text-sm text-muted">
          @{person.username}
          {person.location && ` • ${person.location}`}
          {person.isSample && ' • Sample'}
        </span>
      </span>
    </Link>
  )
}
