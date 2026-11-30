'use client'

import { Mail } from 'lucide-react'
import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { Notice } from '@/components/ui/States'
import { messageFor } from '@/data/errors'
import { useRepository } from '@/data/hooks'
import { SIGN_IN } from '@/lib/backend'
import { emailError } from '@/lib/validation'

export function ForgotPasswordForm() {
  const repository = useRepository()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | undefined>()
  const [problem, setProblem] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [sent, setSent] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!repository) return
    const found = emailError(email)
    setError(found)
    setProblem(null)
    if (found) return
    setPending(true)
    try {
      await repository.requestPasswordReset(email)
      setSent(true)
    } catch (failure) {
      setProblem(messageFor(failure))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="space-y-5">
      {!SIGN_IN.email ? (
        <Notice>RELLO uses your Google account to sign you in, so there is no password to reset.</Notice>
      ) : sent ? (
        <Notice tone="success">
          If there is an account for that address, we have sent it a link. Open it on this device.
        </Notice>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-3">
          <TextField
            name="email"
            label="Email address"
            icon={Mail}
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            value={email}
            error={error}
            onChange={(event) => {
              setEmail(event.target.value)
              setError(undefined)
            }}
          />
          {problem && <Notice tone="error">{problem}</Notice>}
          <Button type="submit" variant="lavender" size="lg" block pending={pending}>
            Send me a link
          </Button>
        </form>
      )}
      <p className="text-center text-sm">
        <Link href="/signin" className="inline-block py-2 font-bold underline">
          Back to sign in
        </Link>
      </p>
    </div>
  )
}
