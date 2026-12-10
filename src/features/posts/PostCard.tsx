import { Repeat2 } from 'lucide-react'
import Link from 'next/link'
import { CategoryPill } from '@/components/ui/Category'
import { SampleTag } from '@/components/ui/SampleTag'
import { Avatar, Media } from '@/components/ui/Media'
import type { Post, PostView, User } from '@/data/types'
import { cn } from '@/lib/cn'
import { shortLocation } from '@/lib/locations'
import { postHref, profileHref } from '@/lib/navigation'
import { formatDateTime, timeAgo } from '@/lib/time'
import { PostActions } from './PostActions'
import { PostMenu } from './PostMenu'

const LONG_BODY = 220

type CardPost = Pick<
  Post,
  'headline' | 'body' | 'category' | 'location' | 'media' | 'createdAt' | 'editedAt'
> & { author: User }

/** Author, words and picture. Used by the feed, the post page and the preview. */
export function PostBody({
  post,
  href,
  full = false,
  menu,
}: {
  post: CardPost
  /** Where the post and its author lead. Absent in a preview, where nothing links away. */
  href?: { post: string; author: string }
  full?: boolean
  menu?: React.ReactNode
}) {
  const long = post.body.length > LONG_BODY || post.body.split('\n').length > 4
  const Title = full ? 'h1' : 'h3'

  const author = (
    <>
      <Avatar user={post.author} />
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-x-1.5">
          <span className="max-w-full truncate font-semibold">{post.author.displayName}</span>
          {post.author.isSample && <SampleTag />}
        </span>
        <span className="block text-sm text-muted">
          {post.location && `${shortLocation(post.location)} • `}
          <time dateTime={post.createdAt} title={formatDateTime(post.createdAt)}>
            {timeAgo(post.createdAt)}
          </time>
          {post.editedAt && ' • Edited'}
        </span>
      </span>
    </>
  )

  const words = (
    <>
      {post.headline && (
        <Title className={cn('mb-1 leading-snug font-bold tracking-tight', full ? 'text-2xl' : 'text-xl')}>
          {post.headline}
        </Title>
      )}
      <p className={cn('leading-relaxed whitespace-pre-line text-ink/85', !full && long && 'line-clamp-4')}>
        {post.body}
      </p>
    </>
  )

  return (
    <>
      <div className="flex items-start gap-2">
        {href ? (
          <Link href={href.author} className="flex min-w-0 flex-1 items-center gap-3">
            {author}
          </Link>
        ) : (
          <div className="flex min-w-0 flex-1 items-center gap-3">{author}</div>
        )}
        <CategoryPill id={post.category} className="mt-1" />
        {menu}
      </div>

      <div className="mt-3">
        {href && !full ? (
          <Link href={href.post} className="block">
            {words}
          </Link>
        ) : (
          words
        )}
        {href && !full && long && (
          <Link href={href.post} className="inline-block py-1 text-sm font-bold text-link underline">
            Read more
          </Link>
        )}
      </div>

      {full && post.location && <p className="mt-2 text-sm text-muted">{post.location}</p>}

      {post.media && (
        <Media
          media={post.media}
          fit={full || post.media.kind === 'video' ? 'contain' : 'cover'}
          className="mt-3 aspect-[4/3] w-full rounded-2xl sm:aspect-[16/10]"
        />
      )}
    </>
  )
}

export function PostCard({
  post,
  full = false,
  repostedBy,
}: {
  post: PostView
  full?: boolean
  /** Shown above a post that is listed because someone reposted it. */
  repostedBy?: string
}) {
  return (
    <article className="card p-4 transition-shadow duration-200 hover:shadow-pop sm:p-5" aria-label={post.headline || `Post by ${post.author.displayName}`}>
      {repostedBy && (
        <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-muted">
          <Repeat2 className="size-4" aria-hidden="true" />
          {repostedBy} reposted
        </p>
      )}
      <PostBody
        post={post}
        full={full}
        href={{ post: postHref(post.id), author: profileHref(post.author.username) }}
        menu={<PostMenu post={post} />}
      />
      {full && (
        <p className="mt-3 text-sm text-muted">
          Posted {formatDateTime(post.createdAt)}
          {post.editedAt && ` • Edited ${formatDateTime(post.editedAt)}`}
        </p>
      )}
      <div className="mt-3 border-t border-line pt-1.5">
        <PostActions post={post} />
      </div>
    </article>
  )
}
