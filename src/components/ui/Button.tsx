'use client'

import Link from 'next/link'
import type { ComponentProps } from 'react'
import { LoaderCircle } from 'lucide-react'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/i18n'

const VARIANTS = {
  primary: 'bg-violet text-white shadow-sm hover:bg-violet-dark',
  lavender: 'bg-lavender text-ink hover:brightness-95',
  outline: 'border border-ink/25 bg-transparent text-ink hover:border-ink/60 hover:bg-ink/5',
  soft: 'border border-line bg-surface text-ink shadow-sm hover:border-ink/40',
  ghost: 'bg-transparent text-ink hover:bg-ink/5',
  danger: 'bg-danger text-white hover:brightness-90',
} as const

const SIZES = {
  md: 'min-h-11 px-4 text-sm',
  lg: 'min-h-13 px-6 text-base',
} as const

export interface ButtonStyle {
  variant?: keyof typeof VARIANTS
  size?: keyof typeof SIZES
  block?: boolean
}

export const buttonClass = ({ variant = 'primary', size = 'md', block }: ButtonStyle = {}) =>
  cn(
    'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition duration-150 active:scale-[0.98]',
    'disabled:cursor-not-allowed disabled:opacity-55',
    VARIANTS[variant],
    SIZES[size],
    block && 'w-full',
  )

export function Button({
  variant,
  size,
  block,
  pending,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}: ComponentProps<'button'> & ButtonStyle & { pending?: boolean }) {
  const t = useT()
  return (
    <button
      type={type}
      className={cn(buttonClass({ variant, size, block }), className)}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      {...props}
    >
      {pending && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
      {typeof children === 'string' ? t(children) : children}
    </button>
  )
}

export function ButtonLink({
  variant,
  size,
  block,
  className,
  children,
  ...props
}: ComponentProps<typeof Link> & ButtonStyle) {
  const t = useT()
  return (
    <Link className={cn(buttonClass({ variant, size, block }), className)} {...props}>
      {typeof children === 'string' ? t(children) : children}
    </Link>
  )
}

export function IconButton({
  label,
  className,
  type = 'button',
  ...props
}: ComponentProps<'button'> & { label: string }) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex size-11 shrink-0 items-center justify-center rounded-full transition',
        'hover:bg-ink/5 disabled:cursor-not-allowed disabled:opacity-40',
        className,
      )}
      {...props}
    />
  )
}
