'use client'

import { ArrowLeft, Eye, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useGoBack } from '@/components/layout/history'
import { Button, IconButton } from '@/components/ui/Button'
import { CategoryPicker } from '@/components/ui/Category'
import { ConfirmDialog } from '@/components/ui/Dialog'
import { LocationSelect, TextArea, TextField } from '@/components/ui/Field'
import { UseMyLocation } from '@/components/ui/UseMyLocation'
import { Avatar } from '@/components/ui/Media'
import { Notice } from '@/components/ui/States'
import { useToast } from '@/components/ui/Toast'
import { RelloError, messageFor } from '@/data/errors'
import { useRepository } from '@/data/hooks'
import type { CategoryId, PostView, User } from '@/data/types'
import { IS_SHARED } from '@/lib/backend'
import { LIMITS } from '@/lib/limits'
import { postHref } from '@/lib/navigation'
import { hasErrors, validatePost, type Errors, type PostField } from '@/lib/validation'
import { MediaPicker } from './MediaPicker'
import { PostBody } from './PostCard'
import { useMediaDraft } from './useMediaDraft'

type FormErrors = Errors<PostField | 'location'>

export function PostForm({
  author,
  post,
  defaultLocation = null,
}: {
  author: User
  /** The post being edited; absent when writing a new one. */
  post?: PostView
  defaultLocation?: string | null
}) {
  const repository = useRepository()
  const router = useRouter()
  const goBack = useGoBack(post ? postHref(post.id) : '/home')
  const toast = useToast()
  const formRef = useRef<HTMLFormElement>(null)

  const initial = {
    headline: post?.headline ?? '',
    body: post?.body ?? '',
    category: (post?.category ?? null) as CategoryId | null,
    location: post ? post.location : defaultLocation,
  }
  const [values, setValues] = useState(initial)
  const media = useMediaDraft(post?.media ?? null)
  const [errors, setErrors] = useState<FormErrors>({})
  const [problem, setProblem] = useState<string | null>(null)
  const [previewing, setPreviewing] = useState(false)
  const [pending, setPending] = useState(false)
  const [leaving, setLeaving] = useState(false)

  const dirty =
    media.dirty ||
    (Object.keys(initial) as Array<keyof typeof initial>).some((k) => values[k] !== initial[k])

  // Ask the browser to warn before a reload or closed tab throws writing away.
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const set = <K extends keyof typeof initial>(key: K, value: (typeof initial)[K]) => {
    setValues((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  const showErrors = (found: FormErrors) => {
    setPreviewing(false)
    setErrors(found)
    // After the form is back on screen, go to the first problem.
    requestAnimationFrame(() => {
      const element = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid]')
      element?.focus()
      element?.closest('fieldset, div')?.scrollIntoView({ block: 'center' })
    })
  }

  const check = () => {
    const found = validatePost(values)
    if (hasErrors(found)) {
      showErrors(found)
      return false
    }
    setErrors({})
    return true
  }

  const publish = async (event?: FormEvent) => {
    event?.preventDefault()
    setProblem(null)
    if (!repository || !check()) return
    setPending(true)
    try {
      const input = { ...values, category: values.category!, media: media.change }
      const saved = post
        ? await repository.updatePost(post.id, input)
        : await repository.createPost(input)
      toast(post ? 'Changes saved.' : IS_SHARED ? 'Published.' : 'Published. It is saved on this device.')
      router.replace(postHref(saved.id))
    } catch (error) {
      setPending(false)
      if (error instanceof RelloError && error.field === 'media') {
        setPreviewing(false)
        media.setError(error.message)
      } else if (error instanceof RelloError && error.field) {
        showErrors({ [error.field]: error.message })
      } else {
        setProblem(messageFor(error))
      }
    }
  }

  const publishLabel = post ? 'Save changes' : 'Publish post'

  return (
    <div className="pb-6">
      <header className="flex items-center gap-2 py-3">
        <IconButton
          label={previewing ? 'Back to editing' : 'Go back'}
          onClick={() => (previewing ? setPreviewing(false) : dirty ? setLeaving(true) : goBack())}
          className="-ml-2.5"
        >
          <ArrowLeft className="size-6" />
        </IconButton>
        <h1 className="flex-1 text-center text-xl font-bold">
          {previewing ? 'Preview' : post ? 'Edit post' : 'Create post'}
        </h1>
        <IconButton
          label="Close"
          onClick={() => (dirty ? setLeaving(true) : goBack())}
          className="-mr-2.5"
        >
          <X className="size-6" />
        </IconButton>
      </header>

      {previewing ? (
        <div className="space-y-4">
          <article className="card p-4" aria-label="Preview of your post">
            <PostBody
              full
              post={{
                ...values,
                headline: values.headline.trim(),
                body: values.body.trim(),
                category: values.category!,
                media: media.preview,
                author,
                createdAt: post?.createdAt ?? new Date().toISOString(),
                editedAt: post?.editedAt ?? null,
              }}
            />
          </article>
          {problem && <Notice tone="error">{problem}</Notice>}
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="lg" onClick={() => setPreviewing(false)}>
              Keep editing
            </Button>
            <Button variant="lavender" size="lg" pending={pending} onClick={() => publish()}>
              {publishLabel}
            </Button>
          </div>
        </div>
      ) : null}

      {/* Kept on the page while previewing, so nothing typed is lost. */}
      <form ref={formRef} onSubmit={publish} noValidate hidden={previewing} className="space-y-5">
        <div className="flex items-center gap-3">
          <Avatar user={author} size="lg" />
          <div className="min-w-0">
            <p className="truncate font-bold">{author.displayName}</p>
            <p className="truncate text-sm text-muted">@{author.username}</p>
          </div>
        </div>

        <TextField
          name="headline"
          label="Headline (optional)"
          placeholder="Sum it up in a few words"
          value={values.headline}
          error={errors.headline}
          onChange={(event) => set('headline', event.target.value)}
        />
        <TextArea
          name="body"
          label="What's happening in your community?"
          placeholder="Say what you saw, where and when."
          rows={5}
          max={LIMITS.postBody.max}
          value={values.body}
          error={errors.body}
          onChange={(event) => set('body', event.target.value)}
        />
        <MediaPicker draft={media} />
        <CategoryPicker
          value={values.category}
          error={errors.category}
          onChange={(category) => set('category', category)}
        />
        <LocationSelect
          label="Location (optional)"
          value={values.location}
          error={errors.location}
          onChange={(location) => set('location', location)}
        />
        <UseMyLocation onFound={(location) => set('location', location)} />
        <p className="text-sm text-muted">
          Share only what you know. Do not name or accuse anyone, and do not post private details. In
          an emergency, call 112.
        </p>
        {problem && <Notice tone="error">{problem}</Notice>}
        <div className="grid grid-cols-[auto_1fr] gap-2">
          <Button
            variant="outline"
            size="lg"
            onClick={() => {
              if (check()) {
                setPreviewing(true)
                window.scrollTo({ top: 0 })
              }
            }}
          >
            <Eye className="size-5" aria-hidden="true" />
            Preview
          </Button>
          <Button type="submit" variant="lavender" size="lg" pending={pending}>
            {publishLabel}
          </Button>
        </div>
      </form>

      <ConfirmDialog
        open={leaving}
        onClose={() => setLeaving(false)}
        title={post ? 'Discard your changes?' : 'Discard this post?'}
        confirmLabel="Discard"
        onConfirm={goBack}
      >
        What you have written here will be lost.
      </ConfirmDialog>
    </div>
  )
}
