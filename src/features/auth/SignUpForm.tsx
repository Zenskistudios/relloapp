'use client'

import { AtSign, Lock, Mail, User } from 'lucide-react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { Notice } from '@/components/ui/States'
import { RelloError, messageFor } from '@/data/errors'
import { useRepository } from '@/data/hooks'
import { safeNext, signInHref } from '@/lib/navigation'
import { hasErrors, validateSignUp, type Errors, type SignUpField } from '@/lib/validation'
import { AlternativeSignIn, LocalAccountNote } from './AlternativeSignIn'
import { focusFirstError } from './focus'

const FIELDS = [
  { name: 'displayName', label: 'Display name', icon: User, type: 'text', autoComplete: 'name' },
  { name: 'username', label: 'Username', icon: AtSign, type: 'text', autoComplete: 'username' },
  { name: 'email', label: 'Email address', icon: Mail, type: 'email', autoComplete: 'email' },
  { name: 'password', label: 'Password', icon: Lock, type: 'password', autoComplete: 'new-password' },
  { name: 'confirmPassword', label: 'Confirm password', icon: Lock, type: 'password', autoComplete: 'new-password' },
] as const

const EMPTY: Record<SignUpField, string> = {
  displayName: '',
  username: '',
  email: '',
  password: '',
  confirmPassword: '',
}

export function SignUpForm() {
  const repository = useRepository()
  const router = useRouter()
  const next = safeNext(useSearchParams().get('next'))
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState<Errors<SignUpField>>({})
  const [problem, setProblem] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!repository) return
    const form = event.currentTarget
    const found = validateSignUp(values)
    setErrors(found)
    setProblem(null)
    if (hasErrors(found)) return focusFirstError(form, found)

    setPending(true)
    try {
      await repository.signUp(values)
      router.replace(next)
    } catch (error) {
      if (error instanceof RelloError && error.field) {
        const field = { [error.field]: error.message }
        setErrors(field)
        focusFirstError(form, field)
      } else {
        setProblem(messageFor(error))
      }
      setPending(false)
    }
  }

  return (
    <div className="space-y-5">
      <form onSubmit={submit} noValidate className="space-y-3">
        {FIELDS.map(({ name, label, icon, type, autoComplete }) => (
          <TextField
            key={name}
            name={name}
            label={label}
            hideLabel
            placeholder={label}
            icon={icon}
            type={type}
            autoComplete={autoComplete}
            autoCapitalize={name === 'displayName' ? 'words' : 'none'}
            spellCheck={false}
            hint={name === 'password' ? 'At least 8 characters, with a letter and a number.' : undefined}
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
          Create account
        </Button>
        <p className="text-center text-sm">
          By continuing, you agree to our{' '}
          <Link href="/terms" className="font-semibold underline">
            Terms of Service
          </Link>{' '}
          and{' '}
          <Link href="/privacy" className="font-semibold underline">
            Privacy Policy
          </Link>
          .
        </p>
      </form>
      <AlternativeSignIn onSignedIn={() => router.replace(next)} />
      <p className="text-center text-sm">
        Already have an account?{' '}
        <Link href={signInHref(next)} className="inline-block py-2 font-bold underline">
          Sign in
        </Link>
      </p>
      <LocalAccountNote />
    </div>
  )
}
