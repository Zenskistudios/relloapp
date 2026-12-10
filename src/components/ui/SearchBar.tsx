import { Search, X } from 'lucide-react'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

export function SearchBar({
  label,
  value,
  onValueChange,
  className,
  ...props
}: {
  label: string
  value: string
  onValueChange: (value: string) => void
} & Omit<ComponentProps<'input'>, 'value' | 'onChange'>) {
  return (
    <div
      className={cn(
        'flex min-h-12 items-center gap-2.5 rounded-full border border-line bg-ink/[0.045] pl-4',
        'focus-within:border-violet focus-within:bg-surface',
        className,
      )}
    >
      <Search className="size-5 shrink-0 text-muted" aria-hidden="true" />
      <input
        type="search"
        aria-label={label}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        className="min-h-11 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"
        enterKeyHint="search"
        maxLength={100}
        {...props}
      />
      {value && (
        <button
          type="button"
          className="flex size-11 shrink-0 items-center justify-center rounded-full"
          onClick={() => onValueChange('')}
          aria-label="Clear search"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  )
}
