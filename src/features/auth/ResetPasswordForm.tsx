'use client'

import { Lock } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { Button, ButtonLink } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { Loading, Notice } from '@/components/ui/States'
import { useToast } from '@/components/ui/Toast'
import { RelloError, messageFor } from '@/data/errors'
import { useRepository, useViewer } from '@/data/hooks'
import { newPasswordError } from '@/lib/validation'

/** Where the link in a password reset email lands, already signed in. */
export function ResetPasswordForm() {
  const repository = useRepository()
  const viewer = useViewer()
  const router = useRouter()
  const toast = useToast()
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | undefined>()
  const [problem, setProblem] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  if (viewer.loading) return <Loading />
  if (!viewer.data) {
    return (
      <div className="space-y-4">
        <Notice tone="error">
          This link has expired or was opened on another device. Ask for a new one.
        </Notice>
        <ButtonLink href="/forgot-password" variant="lavender" size="lg" block>
          Send a new link
        </ButtonLink>
      </div>
    )
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!repository) return
    const found = newPasswordError(password)
    setError(found)
    setProblem(null)
    if (found) return
    setPending(true)
    try {
      await repository.setNewPassword(password)
      toast('Password changed.')
      router.replace('/home')
    } catch (failure) {
      setPending(false)
      if (failure instanceof RelloError && failure.field === 'newPassword') setError(failure.message)
      else setProblem(messageFor(failure))
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <TextField
        name="newPassword"
        label="New password"
        icon={Lock}
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters, with a letter and a number."
        value={password}
        error={error}
        onChange={(event) => {
          setPassword(event.target.value)
          setError(undefined)
        }}
      />
      {problem && <Notice tone="error">{problem}</Notice>}
      <Button type="submit" variant="lavender" size="lg" block pending={pending}>
        Save new password
      </Button>
    </form>
  )
}
