'use client'

import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { CategoryPicker } from '@/components/ui/Category'
import { LocationSelect, TextArea } from '@/components/ui/Field'
import { Notice } from '@/components/ui/States'
import { useToast } from '@/components/ui/Toast'
import { RelloError, messageFor } from '@/data/errors'
import { useRepository } from '@/data/hooks'
import type { CategoryId } from '@/data/types'
import { RequireAccount } from '@/features/auth/RequireAccount'
import { MediaPicker } from '@/features/posts/MediaPicker'
import { useMediaDraft } from '@/features/posts/useMediaDraft'
import { IS_SHARED } from '@/lib/backend'
import { categoryOf } from '@/lib/categories'
import { cn } from '@/lib/cn'
import { LIMITS } from '@/lib/limits'
import { storyError } from '@/lib/validation'

function StoryForm() {
  const repository = useRepository()
  const router = useRouter()
  const toast = useToast()
  const [text, setText] = useState('')
  const [category, setCategory] = useState<CategoryId>('notice')
  const [location, setLocation] = useState<string | null>(null)
  const media = useMediaDraft()
  const [error, setError] = useState<string | undefined>()
  const [problem, setProblem] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!repository) return
    const found = storyError(text, media.added !== null)
    setError(found)
    setProblem(null)
    if (found) return
    setPending(true)
    try {
      await repository.addStory({ text, category, location, media: media.added })
      toast('Story added. It disappears in 24 hours.')
      router.replace('/stories')
    } catch (failure) {
      setPending(false)
      if (failure instanceof RelloError && failure.field === 'media') media.setError(failure.message)
      else if (failure instanceof RelloError && failure.field === 'text') setError(failure.message)
      else setProblem(messageFor(failure))
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      {media.preview ? null : (
        <div
          className={cn(
            'flex aspect-[4/3] items-center justify-center rounded-card p-6 text-center font-display text-2xl font-bold whitespace-pre-line',
            categoryOf(category).fill,
          )}
          aria-hidden="true"
        >
          {text.trim() || 'Your story preview'}
        </div>
      )}
      <MediaPicker draft={media} />
      <TextArea
        label={media.preview ? 'Caption (optional)' : 'Your update'}
        rows={3}
        max={LIMITS.storyText.max}
        value={text}
        error={error}
        onChange={(event) => {
          setText(event.target.value)
          setError(undefined)
        }}
      />
      <CategoryPicker legend="Category and colour" value={category} onChange={setCategory} />
      <LocationSelect label="Location (optional)" value={location} onChange={setLocation} />
      {problem && <Notice tone="error">{problem}</Notice>}
      <Button type="submit" variant="lavender" size="lg" block pending={pending}>
        Share story
      </Button>
      <p className="text-center text-sm text-muted">
        Visible for 24 hours.{IS_SHARED ? ' Anyone can see it.' : ' In this preview, only in this browser.'}
      </p>
    </form>
  )
}

export function StoryComposer() {
  return (
    <>
      <PageHeader title="New story" back="/stories" />
      <RequireAccount reason="add a story">{(viewer) => <StoryForm key={viewer.user.id} />}</RequireAccount>
    </>
  )
}
