'use client'

import {
  ChevronLeft,
  ChevronRight,
  Flag,
  MapPin,
  Pause,
  Play,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useGoBack } from '@/components/layout/history'
import { Button, ButtonLink, IconButton } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/Dialog'
import { Avatar, useMediaUrl } from '@/components/ui/Media'
import { useQuery, useRepository, useViewer } from '@/data/hooks'
import { messageFor } from '@/data/errors'
import type { StoryGroup, StoryView } from '@/data/types'
import { ReportDialog } from '@/features/posts/ReportDialog'
import { categoryOf } from '@/lib/categories'
import { cn } from '@/lib/cn'
import { profileHref, signInHref } from '@/lib/navigation'
import { expiresIn, isExpired, timeAgo } from '@/lib/time'
import { storyHref } from './StoriesRow'

/** How long a story without video stays on screen. */
export const STORY_SECONDS = 7

const watchVisibility = (listener: () => void) => {
  document.addEventListener('visibilitychange', listener)
  return () => document.removeEventListener('visibilitychange', listener)
}
const usePageHidden = () =>
  useSyncExternalStore(watchVisibility, () => document.hidden, () => false)

/** The time, refreshed now and then so stories expire while the viewer is open. */
function useNow(interval = 5000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), interval)
    return () => window.clearInterval(timer)
  }, [interval])
  return now
}

/** The filling bar for the story being watched. */
function TimedProgress({ paused, onDone }: { paused: boolean; onDone: () => void }) {
  const bar = useRef<HTMLSpanElement>(null)
  const elapsed = useRef(0)
  const done = useRef(onDone)
  useEffect(() => {
    done.current = onDone
  })

  useEffect(() => {
    if (paused) return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      // A long gap means the page was asleep; do not count it as watching.
      elapsed.current += Math.min(Math.max(now - last, 0), 100)
      last = now
      const ratio = Math.min(1, elapsed.current / (STORY_SECONDS * 1000))
      if (bar.current) bar.current.style.transform = `scaleX(${ratio})`
      if (ratio >= 1) done.current()
      else frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [paused])

  return <span ref={bar} className="block h-full origin-left scale-x-0 bg-white" />
}

function Stage({
  story,
  paused,
  muted,
  onProgress,
  onEnded,
  onReady,
}: {
  story: StoryView
  paused: boolean
  muted: boolean
  onProgress: (ratio: number) => void
  onEnded: () => void
  onReady: () => void
}) {
  const { url, loading } = useMediaUrl(story.media?.src)
  const video = useRef<HTMLVideoElement>(null)
  const [failed, setFailed] = useState(false)
  const broken = story.media && (failed || (!loading && !url))

  useEffect(() => {
    const element = video.current
    if (!element) return
    if (paused) element.pause()
    // The browser may refuse to start a video; the play button then does it.
    else void element.play().catch(() => undefined)
  }, [paused, url])

  useEffect(() => {
    if (!story.media || broken) onReady()
  }, [story.media, broken, onReady])

  if (!story.media) {
    return (
      <div
        className={cn(
          'flex size-full items-center justify-center px-14 text-center text-ink',
          categoryOf(story.category).fill,
        )}
      >
        <p className="max-h-full overflow-y-auto font-display text-3xl leading-tight font-bold whitespace-pre-line">
          {story.text}
        </p>
      </div>
    )
  }

  if (broken) {
    return (
      <p className="flex size-full items-center justify-center px-14 text-center">
        This {story.media.kind === 'video' ? 'video' : 'photo'} could not be loaded.
      </p>
    )
  }

  if (!url) return <p className="flex size-full items-center justify-center">Loading…</p>

  return story.media.kind === 'video' ? (
    <video
      ref={video}
      src={url}
      muted={muted}
      playsInline
      className="size-full object-contain"
      aria-label={story.media.alt || 'Story video'}
      onLoadedData={onReady}
      onTimeUpdate={(event) => {
        const { currentTime, duration } = event.currentTarget
        if (Number.isFinite(duration) && duration > 0) onProgress(currentTime / duration)
      }}
      onEnded={onEnded}
      onError={() => setFailed(true)}
    />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={story.media.alt}
      className="size-full object-contain"
      onLoad={onReady}
      onError={() => setFailed(true)}
    />
  )
}

const startOf = (group: StoryGroup) => (group.stories.find((s) => !s.seen) ?? group.stories[0]!).id

export function StoryViewer({ userId }: { userId: string }) {
  const repository = useRepository()
  const router = useRouter()
  const viewer = useViewer().data
  const requested = useSearchParams().get('story')
  const close = useGoBack('/stories')
  const query = useQuery('stories', (r) => r.listStoryGroups())
  const now = useNow()
  const hidden = usePageHidden()

  const groups = query.data
    ?.map((g) => ({ ...g, stories: g.stories.filter((s) => !isExpired(s.expiresAt, now)) }))
    .filter((g) => g.stories.length > 0)

  // The order of people is fixed on opening, so watching does not reshuffle them.
  const [order, setOrder] = useState<string[] | null>(null)
  if (!order && groups) setOrder(groups.map((g) => g.author.id))

  const [at, setAt] = useState<{ userId: string; storyId: string | null; run: number }>({
    userId,
    storyId: requested,
    run: 0,
  })
  const group = groups?.find((g) => g.author.id === at.userId)
  // Choose a story once the person's stories are known, and again if it vanishes.
  if (group && !group.stories.some((s) => s.id === at.storyId)) {
    setAt({ ...at, storyId: startOf(group) })
  }
  const index = group ? group.stories.findIndex((s) => s.id === at.storyId) : -1
  const story = group?.stories[index]

  const [userPaused, setUserPaused] = useState(false)
  const [holding, setHolding] = useState(false)
  const [muted, setMuted] = useState(true)
  const [readyFor, setReadyFor] = useState<string | null>(null)
  const [dialog, setDialog] = useState<'report' | 'delete' | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const videoBar = useRef<HTMLSpanElement>(null)

  const runKey = story ? `${story.id}:${at.run}` : ''
  const paused = userPaused || holding || hidden || dialog !== null

  const show = (nextUser: string, storyId: string) =>
    setAt((current) => ({ userId: nextUser, storyId, run: current.run + 1 }))

  /** The next person with something to show, going one way through the order. */
  const neighbour = (step: 1 | -1) => {
    if (!order || !groups) return undefined
    for (let i = order.indexOf(at.userId) + step; i >= 0 && i < order.length; i += step) {
      const found = groups.find((g) => g.author.id === order[i])
      if (found) return found
    }
  }

  const next = () => {
    if (!group) return
    const following = group.stories[index + 1]
    if (following) return show(group.author.id, following.id)
    const person = neighbour(1)
    if (person) show(person.author.id, startOf(person))
    else close()
  }

  const previous = () => {
    if (!group || !story) return
    const earlier = group.stories[index - 1]
    if (earlier) return show(group.author.id, earlier.id)
    const person = neighbour(-1)
    if (person) show(person.author.id, person.stories[person.stories.length - 1]!.id)
    else show(group.author.id, story.id) // The very first one starts again.
  }

  const storyId = story?.id
  useEffect(() => {
    if (storyId) repository?.markStorySeen(storyId).catch(() => undefined)
  }, [repository, storyId])

  const keys = useRef<(event: KeyboardEvent) => void>(() => {})
  useEffect(() => {
    keys.current = (event) => {
      if (dialog !== null || event.altKey || event.ctrlKey || event.metaKey) return
      if (event.key === 'ArrowRight') next()
      else if (event.key === 'ArrowLeft') previous()
      else if (event.key === 'Escape') close()
      else if (event.key === ' ' && !(event.target as HTMLElement).closest('button, a')) {
        event.preventDefault()
        setUserPaused((value) => !value)
      }
    }
  })
  useEffect(() => {
    const listener = (event: KeyboardEvent) => keys.current(event)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])

  const frame = (children: React.ReactNode) => (
    <main className="fixed inset-0 flex justify-center bg-black text-white sm:items-center sm:p-6">
      <div className="relative flex size-full flex-col overflow-hidden bg-ink sm:max-h-[52rem] sm:max-w-md sm:rounded-3xl">
        {children}
      </div>
    </main>
  )

  const message = (title: string, action?: React.ReactNode) =>
    frame(
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
        <h1 className="text-2xl font-bold">{title}</h1>
        {action}
        <ButtonLink href="/stories" variant="lavender">
          All stories
        </ButtonLink>
      </div>,
    )

  if (query.error) {
    return message('Stories did not load', <Button onClick={query.reload}>Try again</Button>)
  }
  if (!groups) return frame(<p role="status" className="m-auto">Loading story…</p>)
  if (!group || !story) {
    return message(
      'This story is no longer available',
      <p className="text-white/80">Stories disappear 24 hours after they are shared.</p>,
    )
  }

  const { author } = group
  const isVideo = story.media?.kind === 'video'

  return frame(
    <>
      <h1 className="sr-only">{author.displayName}’s story</h1>
      <div className="absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-black/75 to-transparent px-3 pt-3 pb-6">
        <div
          className="flex gap-1.5"
          role="progressbar"
          aria-label={`Story ${index + 1} of ${group.stories.length}`}
          aria-valuemin={1}
          aria-valuemax={group.stories.length}
          aria-valuenow={index + 1}
        >
          {group.stories.map((item, i) => (
            <span key={item.id} className="h-1 flex-1 overflow-hidden rounded-full bg-white/35">
              {i < index ? (
                <span className="block h-full bg-white" />
              ) : i === index ? (
                isVideo ? (
                  <span key={runKey} ref={videoBar} className="block h-full origin-left scale-x-0 bg-white" />
                ) : (
                  <TimedProgress
                    key={runKey}
                    paused={paused || readyFor !== runKey}
                    onDone={next}
                  />
                )
              ) : null}
            </span>
          ))}
        </div>
        <div className="mt-2 flex items-center gap-2">
          <Link href={profileHref(author.username)} className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5">
            <Avatar user={author} size="sm" className="ring-2 ring-white" />
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold">{author.displayName}</span>
              <span className="block truncate text-xs text-white/85">
                {timeAgo(story.createdAt, now)} • {expiresIn(story.expiresAt, now)}
                {author.isSample && ' • Sample'}
              </span>
            </span>
          </Link>
          <IconButton label={userPaused ? 'Play' : 'Pause'} onClick={() => setUserPaused((v) => !v)} className="hover:bg-white/15">
            {userPaused ? <Play className="size-5" /> : <Pause className="size-5" />}
          </IconButton>
          {isVideo && (
            <IconButton label={muted ? 'Turn sound on' : 'Turn sound off'} onClick={() => setMuted((v) => !v)} className="hover:bg-white/15">
              {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
            </IconButton>
          )}
          <IconButton label="Close stories" onClick={close} className="hover:bg-white/15">
            <X className="size-6" />
          </IconButton>
        </div>
      </div>

      {/* Press and hold anywhere on the story to pause it. */}
      <div
        className="relative min-h-0 flex-1 touch-manipulation select-none"
        onPointerDown={() => setHolding(true)}
        onPointerUp={() => setHolding(false)}
        onPointerCancel={() => setHolding(false)}
        onPointerLeave={() => setHolding(false)}
        onContextMenu={(event) => event.preventDefault()}
        data-testid="story-stage"
        data-story={story.id}
      >
        <Stage
          key={runKey}
          story={story}
          paused={paused}
          muted={muted}
          onReady={() => setReadyFor(runKey)}
          onProgress={(ratio) => {
            if (videoBar.current) videoBar.current.style.transform = `scaleX(${ratio})`
          }}
          onEnded={next}
        />
      </div>

      <button
        type="button"
        onClick={previous}
        aria-label="Previous story"
        className="absolute top-1/2 left-2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-black/45"
      >
        <ChevronLeft className="size-6" />
      </button>
      <button
        type="button"
        onClick={next}
        aria-label="Next story"
        className="absolute top-1/2 right-2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-black/45"
      >
        <ChevronRight className="size-6" />
      </button>

      <div className="pb-safe z-20 bg-ink px-4 pt-3">
        {story.media && story.text && (
          <p className="max-h-32 overflow-y-auto font-display text-2xl leading-tight font-bold whitespace-pre-line">
            {story.text}
          </p>
        )}
        {story.media?.credit && (
          <p className="mt-1 text-xs text-white/75">
            Photo:{' '}
            <a href={story.media.credit.url} target="_blank" rel="noreferrer" className="underline">
              {story.media.credit.name}
            </a>
          </p>
        )}
        {problem && <p role="alert" className="mt-1 text-sm text-coral">{problem}</p>}
        <div className="flex min-h-16 items-center justify-between gap-3">
          <p className="flex min-w-0 items-center gap-1.5 text-sm">
            {story.location && (
              <>
                <MapPin className="size-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{story.location}</span>
              </>
            )}
          </p>
          {story.isAuthor ? (
            <Button variant="soft" onClick={() => setDialog('delete')}>
              <Trash2 className="size-4" aria-hidden="true" />
              Delete
            </Button>
          ) : (
            <Button
              variant="soft"
              onClick={() => {
                if (viewer) setDialog('report')
                else router.push(signInHref(storyHref(author.id)))
              }}
            >
              <Flag className="size-4" aria-hidden="true" />
              Report
            </Button>
          )}
        </div>
      </div>

      <ReportDialog
        target={dialog === 'report' ? { type: 'story', id: story.id } : null}
        onClose={() => setDialog(null)}
      />
      <ConfirmDialog
        open={dialog === 'delete'}
        onClose={() => setDialog(null)}
        title="Delete this story?"
        confirmLabel="Delete story"
        onConfirm={async () => {
          setProblem(null)
          try {
            const last = group.stories.length === 1
            await repository!.deleteStory(story.id)
            if (last) router.replace('/stories')
          } catch (error) {
            setProblem(messageFor(error))
            throw error
          }
        }}
      >
        This cannot be undone.
      </ConfirmDialog>
    </>,
  )
}
