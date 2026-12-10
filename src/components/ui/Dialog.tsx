'use client'

import { X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { messageFor } from '@/data/errors'
import { cn } from '@/lib/cn'
import { Button, IconButton } from './Button'
import { Notice } from './States'

/**
 * A modal panel built on the browser's <dialog>, which keeps focus inside and
 * closes on Escape. Focus goes back to what opened it. Rendered only while open.
 */
export function Dialog({
  open,
  onClose,
  title,
  children,
  side = false,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  /** Slide in from the right, for menus. */
  side?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!open || !dialog) return
    const opener = document.activeElement
    if (!dialog.open) dialog.showModal()
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
      dialog.close()
      // The panel has already left the page, so the browser cannot do this itself.
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [open])

  if (!open) return null

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        // A click on the dialog element itself is a click on the dimmed backdrop.
        if (event.target === event.currentTarget) onClose()
      }}
      className={cn(
        'bg-surface text-ink backdrop:bg-black/55 backdrop:backdrop-blur-[2px]',
        side
          ? 'm-0 ml-auto h-dvh max-h-dvh w-[min(20rem,88vw)] border-l border-line shadow-pop'
          : 'm-auto max-h-[90dvh] w-[min(30rem,calc(100vw-2rem))] rounded-card border border-line shadow-pop',
      )}
    >
      <div className="p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id={titleId} className="text-xl font-bold">
            {title}
          </h2>
          <IconButton label="Close" onClick={onClose}>
            <X className="size-5" />
          </IconButton>
        </div>
        {children}
      </div>
    </dialog>
  )
}

/** Asks before doing something that cannot be undone. */
export function ConfirmDialog({
  open,
  onClose,
  title,
  children,
  confirmLabel,
  onConfirm,
  danger = true,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  confirmLabel: string
  onConfirm: () => Promise<void> | void
  danger?: boolean
}) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const close = () => {
    setError(null)
    onClose()
  }

  const confirm = async () => {
    setPending(true)
    setError(null)
    try {
      await onConfirm()
      close()
    } catch (problem) {
      setError(messageFor(problem))
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open={open} onClose={close} title={title}>
      <div className="space-y-4">
        <div className="text-sm text-muted">{children}</div>
        {error && <Notice tone="error">{error}</Notice>}
        <div className="flex justify-end gap-2">
          <Button variant="soft" onClick={close}>
            Cancel
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} pending={pending} onClick={confirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
