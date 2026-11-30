'use client'

import { useId, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { TextArea } from '@/components/ui/Field'
import { Notice } from '@/components/ui/States'
import { messageFor } from '@/data/errors'
import { useRepository } from '@/data/hooks'
import { REPORT_REASONS, type Report, type ReportReason } from '@/data/types'
import { IS_SHARED } from '@/lib/backend'
import { LIMITS } from '@/lib/limits'
import { REASON_LABELS } from '@/lib/reports'

export function ReportDialog({
  target,
  onClose,
}: {
  /** What is being reported; null keeps the dialog closed. */
  target: Report['target'] | null
  onClose: () => void
}) {
  return (
    <Dialog open={target !== null} onClose={onClose} title={`Report ${target?.type ?? ''}`}>
      {target && <ReportForm key={target.id} target={target} onClose={onClose} />}
    </Dialog>
  )
}

function ReportForm({ target, onClose }: { target: Report['target']; onClose: () => void }) {
  const repository = useRepository()
  const group = useId()
  const [reason, setReason] = useState<ReportReason | null>(null)
  const [details, setDetails] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [done, setDone] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!repository) return
    if (!reason) return setProblem('Choose a reason.')
    setPending(true)
    setProblem(null)
    try {
      await repository.submitReport({ target, reason, details })
      setDone(true)
    } catch (error) {
      setProblem(messageFor(error))
    } finally {
      setPending(false)
    }
  }

  if (done) {
    return (
      <div className="space-y-4">
        <Notice tone="success">
          {IS_SHARED ? (
            <>
              Thank you. Your report has been sent to the people who run RELLO. If someone is in
              danger, call 112.
            </>
          ) : (
            <>
              Your report is saved on this device. In this preview it is{' '}
              <strong>not sent to anyone</strong>. If someone is in danger, call 112.
            </>
          )}
        </Notice>
        <Button block onClick={onClose}>
          Done
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <fieldset>
        <legend className="mb-1 text-sm font-semibold">What is wrong?</legend>
        {REPORT_REASONS.map((value) => (
          <label key={value} className="flex min-h-11 cursor-pointer items-center gap-3">
            <input
              type="radio"
              name={group}
              checked={reason === value}
              onChange={() => {
                setReason(value)
                setProblem(null)
              }}
              className="size-5 accent-violet"
            />
            {REASON_LABELS[value]}
          </label>
        ))}
      </fieldset>
      <TextArea
        label="Details (optional)"
        rows={3}
        max={LIMITS.reportDetails.max}
        value={details}
        onChange={(event) => setDetails(event.target.value)}
      />
      {problem && <Notice tone="error">{problem}</Notice>}
      <div className="flex justify-end gap-2">
        <Button variant="soft" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" pending={pending}>
          {IS_SHARED ? 'Send report' : 'Save report'}
        </Button>
      </div>
    </form>
  )
}
