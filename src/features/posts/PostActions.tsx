'use client'

import { Bookmark, Heart, MessageCircle, Repeat2, Share2 } from 'lucide-react'
import Link from 'next/link'
import { useToast } from '@/components/ui/Toast'
import type { PostView } from '@/data/types'
import { useAction } from '@/features/auth/useAction'
import { cn } from '@/lib/cn'
import { postHref } from '@/lib/navigation'
import { whatsappUrl } from '@/lib/share'

const actionClass =
  'inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-2 text-sm font-semibold tabular-nums transition hover:bg-ink/5 active:scale-95'

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

export function PostActions({ post }: { post: PostView }) {
  const act = useAction()
  const toast = useToast()
  const { counts, viewer } = post

  return (
    <div className="flex items-center justify-between gap-1">
      <div className="-ml-2 flex items-center gap-1 sm:gap-4">
        <button
          type="button"
          className={cn(actionClass, viewer.liked && 'text-danger-ink')}
          aria-pressed={viewer.liked}
          aria-label={`Like, ${plural(counts.likes, 'like')}`}
          onClick={() => act((repository) => repository.setLiked(post.id, !viewer.liked))}
        >
          <Heart className={cn('size-5.5', viewer.liked && 'fill-current')} aria-hidden="true" />
          {counts.likes}
        </button>
        <Link
          href={`${postHref(post.id)}#comments`}
          className={actionClass}
          aria-label={`Comments, ${plural(counts.comments, 'comment')}`}
        >
          <MessageCircle className="size-5.5" aria-hidden="true" />
          {counts.comments}
        </Link>
        <button
          type="button"
          className={cn(actionClass, viewer.reposted && 'text-repost')}
          aria-pressed={viewer.reposted}
          aria-label={`Repost, ${plural(counts.reposts, 'repost')}`}
          onClick={async () => {
            if (viewer.isAuthor) return toast('You cannot repost your own post.')
            const done = await act((repository) =>
              repository.setReposted(post.id, !viewer.reposted),
            )
            if (done) toast(viewer.reposted ? 'Repost removed.' : 'Reposted to your profile.')
          }}
        >
          <Repeat2 className="size-6" strokeWidth={viewer.reposted ? 2.8 : 2} aria-hidden="true" />
          {counts.reposts}
        </button>
      </div>
      <div className="-mr-2 flex items-center gap-1">
        <button
          type="button"
          className={actionClass}
          aria-label="Share on WhatsApp"
          title="Share on WhatsApp"
          onClick={() => window.open(whatsappUrl(window.location.origin, post), '_blank', 'noopener')}
        >
          <Share2 className="size-5.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          className={cn(actionClass, viewer.bookmarked && 'text-link')}
          aria-pressed={viewer.bookmarked}
          aria-label="Bookmark"
          title={viewer.bookmarked ? 'Remove bookmark' : 'Bookmark'}
          onClick={async () => {
            const done = await act((repository) =>
              repository.setBookmarked(post.id, !viewer.bookmarked),
            )
            if (done) toast(viewer.bookmarked ? 'Removed from bookmarks.' : 'Saved to bookmarks.')
          }}
        >
          <Bookmark className={cn('size-5.5', viewer.bookmarked && 'fill-current')} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
