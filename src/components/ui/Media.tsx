'use client'

import { Download, ImageOff } from 'lucide-react'
import { useState, type ComponentProps } from 'react'
import { useQuery } from '@/data/hooks'
import type { MediaRef, User } from '@/data/types'
import { cn } from '@/lib/cn'
import { useDataSaver } from '@/lib/dataSaver'

/** The address to load a saved picture or video from. */
export function useMediaUrl(src: string | null | undefined) {
  const query = useQuery(`media:${src ?? ''}`, (repository) =>
    src ? repository.resolveMediaUrl(src) : Promise.resolve(null),
  )
  return { url: query.data ?? null, loading: query.loading }
}

export function Media({
  media,
  className,
  fit = 'cover',
  videoProps,
  showCredit = true,
}: {
  media: MediaRef
  /** Sets the size and shape of the frame. */
  className?: string
  fit?: 'cover' | 'contain'
  videoProps?: ComponentProps<'video'>
  showCredit?: boolean
}) {
  const { url, loading } = useMediaUrl(media.src)
  const [failed, setFailed] = useState<string | null>(null)
  const [tapped, setTapped] = useState(false)
  const dataSaver = useDataSaver()
  const broken = (!loading && !url) || (url !== null && failed === url)
  // With data saver on, nothing is downloaded until the person taps for it.
  const held = dataSaver && !tapped && !broken
  const fitClass = fit === 'cover' ? 'object-cover' : 'object-contain'

  return (
    <figure className={cn('relative overflow-hidden rounded-xl bg-sand', className)}>
      {broken ? (
        <div className="flex size-full min-h-28 flex-col items-center justify-center gap-2 p-4 text-center text-sm text-ink">
          <ImageOff className="size-6" aria-hidden="true" />
          <span>{media.alt || 'This file'} could not be loaded.</span>
        </div>
      ) : held ? (
        <button
          type="button"
          onClick={() => setTapped(true)}
          className="flex size-full min-h-40 flex-col items-center justify-center gap-2 p-4 text-center text-sm font-semibold text-ink hover:bg-ink/5"
        >
          <Download className="size-6" aria-hidden="true" />
          <span>Tap to load {media.kind === 'video' ? 'video' : 'photo'}</span>
          <span className="font-normal text-muted">Data saver is on</span>
          <span className="sr-only">{media.alt}</span>
        </button>
      ) : url === null ? (
        <div className="size-full min-h-28 animate-pulse" role="status" aria-label="Loading media" />
      ) : media.kind === 'video' ? (
        <video
          src={url}
          className={cn('size-full bg-black', fitClass)}
          controls
          playsInline
          preload="metadata"
          aria-label={media.alt || 'Attached video'}
          onError={() => setFailed(url)}
          {...videoProps}
        />
      ) : (
        // Files saved on this device have no server for next/image to resize.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={media.alt}
          className={cn('size-full', fitClass)}
          loading="lazy"
          onError={() => setFailed(url)}
        />
      )}
      {media.credit && showCredit && !broken && (
        <figcaption className="absolute right-1.5 bottom-1.5 rounded-md bg-black/65 px-1.5 py-0.5 text-[0.6875rem] text-white">
          Photo:{' '}
          <a href={media.credit.url} target="_blank" rel="noreferrer" className="underline">
            {media.credit.name}
          </a>
        </figcaption>
      )}
    </figure>
  )
}

const AVATAR_FILLS = ['bg-lavender', 'bg-butter', 'bg-coral', 'bg-sky', 'bg-leaf', 'bg-sand']

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => Array.from(word)[0]?.toUpperCase())
    .join('')

const AVATAR_SIZES = {
  sm: 'size-9 text-xs',
  md: 'size-11 text-sm',
  lg: 'size-15 text-lg',
  xl: 'size-24 text-3xl',
} as const

/** A person's photo, or their initials on a colour of their own. Decorative: name them in text. */
export function Avatar({
  user,
  size = 'md',
  src,
  className,
}: {
  user: Pick<User, 'id' | 'displayName' | 'avatar'>
  size?: keyof typeof AVATAR_SIZES
  /** Shows this address instead, for previewing a new photo. */
  src?: string | null
  className?: string
}) {
  const { url } = useMediaUrl(src === undefined ? user.avatar?.src : src)
  const [failed, setFailed] = useState<string | null>(null)
  const hash = Array.from(user.id).reduce((sum, char) => sum + char.charCodeAt(0), 0)

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-display font-bold text-ink',
        AVATAR_FILLS[hash % AVATAR_FILLS.length],
        AVATAR_SIZES[size],
        className,
      )}
      aria-hidden="true"
    >
      {url && failed !== url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="size-full object-cover" onError={() => setFailed(url)} />
      ) : (
        initials(user.displayName) || '?'
      )}
    </span>
  )
}
