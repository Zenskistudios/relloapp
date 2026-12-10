'use client'

import { AtSign, Camera, ImagePlus, Trash2, User as UserIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useId, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { LocationSelect, TextArea, TextField } from '@/components/ui/Field'
import { Avatar, Media } from '@/components/ui/Media'
import { Notice } from '@/components/ui/States'
import { useToast } from '@/components/ui/Toast'
import { RelloError, messageFor } from '@/data/errors'
import { useRepository } from '@/data/hooks'
import type { Viewer } from '@/data/types'
import { focusFirstError } from '@/features/auth/focus'
import { useMediaDraft, type MediaDraft } from '@/features/posts/useMediaDraft'
import { cn } from '@/lib/cn'
import { IMAGE_ACCEPT, LIMITS } from '@/lib/limits'
import { profileHref } from '@/lib/navigation'
import { bioError, displayNameError, hasErrors, usernameError } from '@/lib/validation'

type Field = 'displayName' | 'username' | 'bio' | 'location'

function ImageButtons({ draft, label }: { draft: MediaDraft; label: string }) {
  const id = useId()
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <input
          id={id}
          type="file"
          accept={IMAGE_ACCEPT}
          className="peer sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) draft.choose(file)
            event.target.value = ''
          }}
        />
        <label
          htmlFor={id}
          className={cn(
            'inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-semibold hover:border-ink',
            'peer-focus-visible:outline-3 peer-focus-visible:outline-violet',
          )}
        >
          {label === 'cover photo' ? <ImagePlus className="size-4" aria-hidden="true" /> : <Camera className="size-4" aria-hidden="true" />}
          {draft.preview ? 'Change' : 'Add'} {label}
        </label>
        {draft.preview && (
          <Button variant="ghost" onClick={draft.remove}>
            <Trash2 className="size-4" aria-hidden="true" />
            Remove {label}
          </Button>
        )}
      </div>
      {draft.error && (
        <p role="alert" className="mt-1 text-sm font-medium text-danger-ink">
          {draft.error}
        </p>
      )}
    </div>
  )
}

export function EditProfileForm({ viewer }: { viewer: Viewer }) {
  const repository = useRepository()
  const router = useRouter()
  const toast = useToast()
  const { user } = viewer
  const [values, setValues] = useState({
    displayName: user.displayName,
    username: user.username,
    bio: user.bio,
    location: user.location,
  })
  const avatar = useMediaDraft(user.avatar, true)
  const cover = useMediaDraft(user.cover, true)
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [problem, setProblem] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const set = <K extends Field>(key: K, value: (typeof values)[K]) => {
    setValues((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!repository) return
    const form = event.currentTarget
    const found = Object.fromEntries(
      Object.entries({
        displayName: displayNameError(values.displayName),
        username: usernameError(values.username),
        bio: bioError(values.bio),
      }).filter(([, message]) => message),
    )
    setErrors(found)
    setProblem(null)
    if (hasErrors(found)) return focusFirstError(form, found)

    setPending(true)
    try {
      const saved = await repository.updateProfile({
        ...values,
        avatar: avatar.change,
        cover: cover.change,
      })
      toast('Profile saved.')
      router.push(profileHref(saved.username))
    } catch (error) {
      setPending(false)
      if (error instanceof RelloError && error.field && error.field !== 'media') {
        const field = { [error.field]: error.message }
        setErrors(field)
        focusFirstError(form, field)
      } else {
        setProblem(messageFor(error))
      }
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div className="space-y-3">
        {cover.preview ? (
          <Media media={cover.preview} className="aspect-[3/1] w-full" />
        ) : (
          <div className="aspect-[3/1] w-full rounded-xl bg-lavender" aria-hidden="true" />
        )}
        <ImageButtons draft={cover} label="cover photo" />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Avatar user={{ ...user, displayName: values.displayName }} size="xl" src={avatar.preview?.src ?? null} />
        <ImageButtons draft={avatar} label="profile photo" />
      </div>
      <TextField
        name="displayName"
        label="Display name"
        icon={UserIcon}
        autoComplete="name"
        value={values.displayName}
        error={errors.displayName}
        onChange={(event) => set('displayName', event.target.value)}
      />
      <TextField
        name="username"
        label="Username"
        icon={AtSign}
        autoCapitalize="none"
        spellCheck={false}
        hint="Changing this changes the address of your profile."
        value={values.username}
        error={errors.username}
        onChange={(event) => set('username', event.target.value)}
      />
      <TextArea
        name="bio"
        label="Bio"
        rows={3}
        max={LIMITS.bio.max}
        value={values.bio}
        error={errors.bio}
        onChange={(event) => set('bio', event.target.value)}
      />
      <LocationSelect
        name="location"
        label="Location (optional)"
        value={values.location}
        error={errors.location}
        onChange={(location) => set('location', location)}
      />
      {problem && <Notice tone="error">{problem}</Notice>}
      <Button type="submit" variant="lavender" size="lg" block pending={pending}>
        Save profile
      </Button>
    </form>
  )
}
