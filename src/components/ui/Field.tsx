'use client'

import { Eye, EyeOff, MapPin, type LucideIcon } from 'lucide-react'
import { useId, useState, type ComponentProps, type ReactNode } from 'react'
import { LOCATION_GROUPS, isKnownLocation, locationValue } from '@/lib/locations'
import { cn } from '@/lib/cn'
import { characterCount } from '@/lib/validation'

const control = cn(
  'w-full min-w-0 rounded-xl border bg-field text-base text-ink placeholder:text-muted',
  'transition-shadow focus-within:border-violet focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-violet)_22%,transparent)]',
)

interface FieldFrame {
  label: string
  /** Keep the label for screen readers only, when the placeholder says enough. */
  hideLabel?: boolean
  hint?: ReactNode
  error?: string
}

function Frame({
  id,
  label,
  hideLabel,
  hint,
  error,
  children,
  aside,
}: FieldFrame & { id: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <div className={cn('flex items-baseline justify-between gap-3', hideLabel && !aside && 'sr-only')}>
        <label htmlFor={id} className={cn('text-sm font-semibold', hideLabel && 'sr-only')}>
          {label}
        </label>
        {aside}
      </div>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm font-medium text-danger-ink" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

const describedBy = (id: string, hint: ReactNode, error: string | undefined) =>
  error ? `${id}-error` : hint ? `${id}-hint` : undefined

export function TextField({
  label,
  hideLabel,
  hint,
  error,
  icon: Icon,
  type = 'text',
  id: givenId,
  className,
  ...props
}: FieldFrame & { icon?: LucideIcon } & ComponentProps<'input'>) {
  const generated = useId()
  const id = givenId ?? generated
  const [revealed, setRevealed] = useState(false)
  const isPassword = type === 'password'

  return (
    <Frame id={id} label={label} hideLabel={hideLabel} hint={hint} error={error}>
      <div
        className={cn(control, 'flex items-stretch overflow-hidden', error ? 'border-danger' : 'border-line', className)}
      >
        {Icon && (
          <span className="flex w-12 shrink-0 items-center justify-center bg-black/[0.035]">
            <Icon className="size-5" aria-hidden="true" />
          </span>
        )}
        <input
          id={id}
          type={isPassword && revealed ? 'text' : type}
          className="min-h-12 w-full min-w-0 bg-transparent px-3.5 outline-none"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, hint, error)}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            className="flex w-12 shrink-0 items-center justify-center"
            onClick={() => setRevealed((value) => !value)}
            aria-label={`${revealed ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
            aria-pressed={revealed}
          >
            {revealed ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
          </button>
        )}
      </div>
    </Frame>
  )
}

export function Counter({ value, max }: { value: string; max: number }) {
  const length = characterCount(value)
  return (
    <span
      className={cn('text-sm tabular-nums', length > max ? 'font-semibold text-danger-ink' : 'text-muted')}
    >
      {length}/{max}
    </span>
  )
}

export function TextArea({
  label,
  hideLabel,
  hint,
  error,
  max,
  value,
  id: givenId,
  className,
  rows = 4,
  ...props
}: FieldFrame & { max: number; value: string } & Omit<ComponentProps<'textarea'>, 'value'>) {
  const generated = useId()
  const id = givenId ?? generated
  return (
    <Frame
      id={id}
      label={label}
      hideLabel={hideLabel}
      hint={hint}
      error={error}
      aside={<span className="ml-auto"><Counter value={value} max={max} /></span>}
    >
      <textarea
        id={id}
        rows={rows}
        value={value}
        className={cn(control, 'block resize-y px-3.5 py-3 outline-none focus:border-violet', error ? 'border-danger' : 'border-line', className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        {...props}
      />
    </Frame>
  )
}

export function SelectField({
  label,
  hideLabel,
  hint,
  error,
  icon: Icon,
  id: givenId,
  children,
  ...props
}: FieldFrame & { icon?: LucideIcon } & ComponentProps<'select'>) {
  const generated = useId()
  const id = givenId ?? generated
  return (
    <Frame id={id} label={label} hideLabel={hideLabel} hint={hint} error={error}>
      <div className={cn(control, 'relative flex items-center', error ? 'border-danger' : 'border-line')}>
        {Icon && <Icon className="pointer-events-none absolute left-3.5 size-5" aria-hidden="true" />}
        <select
          id={id}
          className={cn('min-h-12 w-full min-w-0 rounded-xl bg-transparent pr-3 outline-offset-0', Icon ? 'pl-11' : 'pl-3.5')}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, hint, error)}
          {...props}
        >
          {children}
        </select>
      </div>
    </Frame>
  )
}

export function LocationSelect({
  value,
  onChange,
  emptyLabel = 'Select location',
  includeStates = false,
  ...props
}: FieldFrame & {
  value: string | null
  onChange: (value: string | null) => void
  emptyLabel?: string
  /** Offer "All of Lagos" style choices, for filtering. */
  includeStates?: boolean
  name?: string
}) {
  // Keep a saved place selectable even if it is not (or no longer) in the list.
  const extra =
    value && !isKnownLocation(value) && !LOCATION_GROUPS.some((g) => g.state === value)
      ? value
      : null

  return (
    <SelectField
      {...props}
      icon={MapPin}
      value={value ?? ''}
      onChange={(event) => onChange(event.target.value || null)}
    >
      <option value="">{emptyLabel}</option>
      {extra && <option value={extra}>{extra}</option>}
      {LOCATION_GROUPS.map(({ state, places }) => (
        <optgroup key={state} label={state}>
          {includeStates && <option value={state}>All of {state}</option>}
          {places.map((place) => (
            <option key={place} value={locationValue(place, state)}>
              {place}, {state}
            </option>
          ))}
        </optgroup>
      ))}
    </SelectField>
  )
}

export function Switch({
  label,
  description,
  checked,
  onChange,
  disabled,
}: {
  label: string
  description?: string
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
}) {
  const id = useId()
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <div className="min-w-0">
        <p id={`${id}-label`} className="font-medium">
          {label}
        </p>
        {description && (
          <p id={`${id}-description`} className="text-sm text-muted">
            {description}
          </p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        aria-describedby={description ? `${id}-description` : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className="flex h-11 w-14 shrink-0 items-center justify-center disabled:opacity-50"
      >
        <span
          className={cn(
            'flex h-7 w-12 items-center rounded-full border-[1.5px] border-ink p-0.5 transition',
            checked ? 'bg-lavender' : 'bg-surface',
          )}
        >
          <span className={cn('size-5 rounded-full bg-ink transition-transform', checked && 'translate-x-5')} />
        </span>
      </button>
    </div>
  )
}
