'use client'

import { Copy, Mail } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { SelectField, TextArea } from '@/components/ui/Field'
import { Notice } from '@/components/ui/States'
import { useToast } from '@/components/ui/Toast'
import { CONTACT_EMAIL, mailLink } from '@/lib/operator'

const TOPICS = ['Something is not working', 'A safety concern', 'My account', 'An idea', 'Something else']

export function ReportProblem() {
  const toast = useToast()
  const [topic, setTopic] = useState(TOPICS[0]!)
  const [details, setDetails] = useState('')
  const [error, setError] = useState<string | undefined>()
  const [link, setLink] = useState<string | null>(null)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!details.trim()) return setError('Describe the problem.')
    const href = mailLink(`RELLO: ${topic}`, details.trim())
    setLink(href)
    window.location.href = href
  }

  return (
    <div className="space-y-4">
      <form onSubmit={submit} noValidate className="space-y-4">
        <SelectField label="What is it about?" value={topic} onChange={(e) => setTopic(e.target.value)}>
          {TOPICS.map((value) => (
            <option key={value}>{value}</option>
          ))}
        </SelectField>
        <TextArea
          label="What happened?"
          rows={5}
          max={1000}
          value={details}
          error={error}
          onChange={(event) => {
            setDetails(event.target.value)
            setError(undefined)
            setLink(null)
          }}
        />
        <Button type="submit" variant="lavender" size="lg" block>
          <Mail className="size-5" aria-hidden="true" />
          Write the email
        </Button>
      </form>
      {link && (
        <Notice>
          Your email app should open with the message ready. It is only sent when you press send
          there.{' '}
          <a href={link} className="font-bold underline">
            Open it again
          </a>
        </Notice>
      )}
      <div className="card flex flex-wrap items-center justify-between gap-2 p-4">
        <p className="min-w-0 text-sm">
          No email app? Write to <strong className="break-all">{CONTACT_EMAIL}</strong>
        </p>
        <Button
          variant="soft"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(CONTACT_EMAIL)
              toast('Email address copied.')
            } catch {
              toast('Could not copy. Select the address and copy it.')
            }
          }}
        >
          <Copy className="size-4" aria-hidden="true" />
          Copy address
        </Button>
      </div>
      <p className="text-sm text-muted">If someone is in danger, call 112 (in Lagos, 767).</p>
    </div>
  )
}
