'use client'

import { Lock } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { Button, ButtonLink } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { Notice } from '@/components/ui/States'
import { useToast } from '@/components/ui/Toast'
import { RelloError, messageFor } from '@/data/errors'
import { useRepository } from '@/data/hooks'
import type { Viewer } from '@/data/types'
import { focusFirstError } from '@/features/auth/focus'
import { hasErrors, validatePasswordChange, type Errors, type PasswordChangeField } from '@/lib/validation'

const FIELDS = [
  ['currentPassword', 'Current password', 'current-password'],
  ['newPassword', 'New password', 'new-password'],
  ['confirmPassword', 'Confirm new password', 'new-password'],
] as const

const EMPTY = { currentPassword: '', newPassword: '', confirmPassword: '' }

export function PasswordForm({ viewer }: { viewer: Viewer }) {
  const repository = useRepository()
  const router = useRouter()
  const toast = useToast()
  const [values, setValues] = useState<Record<PasswordChangeField, string>>(EMPTY)
  const [errors, setErrors] = useState<Errors<PasswordChangeField>>({})
  const [problem, setProblem] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  if (viewer.isDemo) {
    return (
      <div className="space-y-4">
        <Notice>
          The shared demo account has no password. To try this, sign out and create your own account.
        </Notice>
        <ButtonLink href="/signup" block>
          Create an account
        </ButtonLink>
      </div>
    )
  }

  if (!viewer.hasPassword) {
    return (
      <Notice>You sign in with Google, so there is no RELLO password to change.</Notice>
    )
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!repository) return
    const form = event.currentTarget
    const found = validatePasswordChange(values)
    setErrors(found)
    setProblem(null)
    if (hasErrors(found)) return focusFirstError(form, found)

    setPending(true)
    try {
      await repository.changePassword(values.currentPassword, values.newPassword)
      toast('Password changed.')
      router.push('/settings')
    } catch (error) {
      setPending(false)
      if (error instanceof RelloError && error.field) {
        const field = { [error.field]: error.message }
        setErrors(field)
        focusFirstError(form, field)
      } else {
        setProblem(messageFor(error))
      }
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {/* Helps password managers attach the new password to the right account. */}
      <input type="email" autoComplete="username" value={viewer.email} readOnly hidden />
      {FIELDS.map(([name, label, autoComplete]) => (
        <TextField
          key={name}
          name={name}
          label={label}
          icon={Lock}
          type="password"
          autoComplete={autoComplete}
          hint={name === 'newPassword' ? 'At least 8 characters, with a letter and a number.' : undefined}
          value={values[name]}
          error={errors[name]}
          onChange={(event) => {
            const { value } = event.target
            setValues((current) => ({ ...current, [name]: value }))
            setErrors((current) => ({ ...current, [name]: undefined }))
          }}
        />
      ))}
      {problem && <Notice tone="error">{problem}</Notice>}
      <Button type="submit" variant="lavender" size="lg" block pending={pending}>
        Change password
      </Button>
    </form>
  )
}
