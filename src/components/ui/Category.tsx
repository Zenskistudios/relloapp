'use client'

import { Check } from 'lucide-react'
import { useId } from 'react'
import type { CategoryId } from '@/data/types'
import { CATEGORIES, categoryOf } from '@/lib/categories'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/i18n'

export function CategoryPill({ id, className }: { id: CategoryId; className?: string }) {
  const category = categoryOf(id)
  const t = useT()
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-bold',
        category.fill,
        className,
      )}
      title={category.label}
    >
      {t(category.short)}
    </span>
  )
}

/** The row of filters: All, then each category. */
export function CategoryChips({
  value,
  onChange,
  activeClass = 'border-ink bg-ink text-on-ink',
}: {
  value: CategoryId | null
  onChange: (value: CategoryId | null) => void
  activeClass?: string
}) {
  const t = useT()
  const options = [{ id: null, short: 'All', label: 'All categories' }, ...CATEGORIES]
  return (
    <div
      role="group"
      aria-label="Filter by category"
      className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 py-1"
    >
      {options.map((option) => {
        const active = value === option.id
        return (
          <button
            key={option.short}
            type="button"
            aria-pressed={active}
            title={option.label}
            onClick={() => onChange(option.id)}
            className={cn(
              'min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold transition',
              active ? activeClass : 'border-line bg-surface hover:border-ink',
            )}
          >
            {t(option.short)}
          </button>
        )
      })}
    </div>
  )
}

/** Six coloured tiles; exactly one can be chosen. */
export function CategoryPicker({
  value,
  onChange,
  legend = 'Select category',
  error,
}: {
  value: CategoryId | null
  onChange: (value: CategoryId) => void
  legend?: string
  error?: string
}) {
  const name = useId()
  return (
    <fieldset aria-describedby={error ? `${name}-error` : undefined}>
      <legend className="mb-2 text-sm font-semibold">
        {legend} <span aria-hidden="true">*</span>
        <span className="sr-only">(required)</span>
      </legend>
      <div className="grid grid-cols-3 gap-2">
        {CATEGORIES.map(({ id, label, icon: Icon, fill }) => {
          const selected = value === id
          return (
            <label
              key={id}
              className={cn(
                'relative flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 p-2 text-center text-xs leading-tight font-bold transition sm:text-sm',
                'has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-violet',
                fill,
                selected ? 'border-ink shadow-pop' : 'border-transparent',
              )}
            >
              <input
                type="radio"
                name={name}
                value={id}
                checked={selected}
                onChange={() => onChange(id)}
                className="sr-only"
                data-invalid={error ? true : undefined}
              />
              {selected && (
                <Check className="absolute top-1.5 right-1.5 size-4" strokeWidth={3} aria-hidden="true" />
              )}
              <Icon className="size-7" aria-hidden="true" />
              {label}
            </label>
          )
        })}
      </div>
      {error && (
        <p id={`${name}-error`} className="mt-1.5 text-sm font-medium text-danger-ink" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  )
}
