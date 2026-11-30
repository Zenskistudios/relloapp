'use client'

import { Lock, Mail } from 'lucide-react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { Notice } from '@/components/ui/States'
import { messageFor } from '@/data/errors'
import { useRepository } from '@/data/hooks'
import { IS_SHARED, SIGN_IN } from '@/lib/backend'
import { safeNext, signUpHref } from '@/lib/navigation'
import { hasErrors, validateSignIn } from '@/lib/validation'
import { AlternativeSignIn, LocalAccountNote } from './AlternativeSignIn'
import { focusFirstError } from './focus'

export function SignInForm() {
  const repository = useRepository()
  const router = useRouter()
  const next = safeNext(useSearchParams().get('next'))
  const [values, setValues] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [problem, setProblem] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!repository) return
    const found = validateSignIn(values)
    setErrors(found)
    setProblem(null)
    if (hasErrors(found)) return focusFirstError(event.currentTarget, found)

    setPending(true)
    try {
      await repository.signIn(values)
      router.replace(next)
    } catch (error) {
      setProblem(messageFor(error))
      setPending(false)
    }
  }

  const change = (name: 'email' | 'password', value: string) => {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
    setProblem(null)
  }

  return (
    <div className="space-y-5">
      {SIGN_IN.email && (
      <form onSubmit={submit} noValidate className="space-y-3">
        <TextField
          name="email"
          label="Email address"
          hideLabel
          placeholder="Email address"
          icon={Mail}
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          value={values.email}
          error={errors.email}
          onChange={(event) => change('email', event.target.value)}
        />
        <TextField
          name="password"
          label="Password"
          hideLabel
          placeholder="Password"
          icon={Lock}
          type="password"
          autoComplete="current-password"
          value={values.password}
          error={errors.password}
          onChange={(event) => change('password', event.target.value)}
        />
        {problem && <Notice tone="error">{problem}</Notice>}
        <Button type="submit" variant="lavender" size="lg" block pending={pending}>
          Sign in
        </Button>
        {IS_SHARED ? (
          <p className="text-center text-sm">
            <Link href="/forgot-password" className="inline-block py-2 font-semibold underline">
              Forgotten your password?
            </Link>
          </p>
        ) : (
          <p className="text-center text-sm text-muted">
            Forgotten your password? Password reset needs the server, which is not connected yet.
          </p>
        )}
      </form>
      )}
      <AlternativeSignIn next={next} onSignedIn={() => router.replace(next)} />
      <p className="text-center text-sm">
        New to RELLO?{' '}
        <Link href={signUpHref(next)} className="inline-block py-2 font-bold underline">
          Create an account
        </Link>
      </p>
      <LocalAccountNote />
    </div>
  )
}
