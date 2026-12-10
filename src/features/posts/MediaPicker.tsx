'use client'

import { ImagePlus, Trash2 } from 'lucide-react'
import { useId } from 'react'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { Media } from '@/components/ui/Media'
import { cn } from '@/lib/cn'
import { LIMITS, MEDIA_ACCEPT } from '@/lib/limits'
import type { MediaDraft } from './useMediaDraft'

export function MediaPicker({ draft }: { draft: MediaDraft }) {
  const id = useId()

  return (
    <div className="space-y-2">
      {draft.preview && (
        <>
          <Media media={draft.preview} fit="contain" className="aspect-[16/10] w-full" />
          {draft.isNew && (
            <TextField
              label="Describe it (optional)"
              hint="Read aloud to people who cannot see it."
              maxLength={LIMITS.altText.max}
              value={draft.alt}
              onChange={(event) => draft.setAlt(event.target.value)}
            />
          )}
        </>
      )}
      <div className="flex gap-2">
        <input
          id={id}
          type="file"
          name="media"
          accept={MEDIA_ACCEPT}
          className="peer sr-only"
          aria-describedby={draft.error ? `${id}-error` : undefined}
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) draft.choose(file)
            // Lets the same file be chosen again after removing it.
            event.target.value = ''
          }}
        />
        <label
          htmlFor={id}
          className={cn(
            'flex flex-1 items-center justify-center rounded-2xl border-[1.5px] border-dashed border-ink/45 bg-field text-center font-semibold transition hover:border-ink',
            'peer-focus-visible:outline-3 peer-focus-visible:outline-violet',
            draft.preview ? 'min-h-12 gap-2 text-sm' : 'min-h-24 flex-col gap-1',
          )}
        >
          <ImagePlus className={draft.preview ? 'size-5' : 'size-7'} aria-hidden="true" />
          {draft.preview ? 'Choose a different file' : 'Add a photo or video'}
          {!draft.preview && <span className="text-sm font-normal text-muted">(max 10MB)</span>}
        </label>
        {draft.preview && (
          <Button variant="soft" onClick={draft.remove}>
            <Trash2 className="size-4" aria-hidden="true" />
            Remove
          </Button>
        )}
      </div>
      {draft.error && (
        <p id={`${id}-error`} role="alert" className="text-sm font-medium text-danger-ink">
          {draft.error}
        </p>
      )}
    </div>
  )
}
