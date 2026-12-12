'use client'

import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/i18n'
import { readTheme, saveTheme, subscribeTheme, type ThemeChoice } from '@/lib/theme'

const CHOICES: Array<[ThemeChoice, string, LucideIcon]> = [
  ['system', 'Auto', Monitor],
  ['light', 'Light', Sun],
  ['dark', 'Dark', Moon],
]

/** Light, dark, or follow the phone. Saved on this device only. */
export function AppearanceSetting() {
  const t = useT()
  const choice = useSyncExternalStore(subscribeTheme, readTheme, () => 'system' as const)
  return (
    <fieldset>
      <legend className="mb-2 text-lg font-bold">{t('Appearance')}</legend>
      <div className="card grid grid-cols-3 gap-1 p-1">
        {CHOICES.map(([value, label, Icon]) => (
          <label
            key={value}
            className={cn(
              'flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-semibold transition',
              'has-focus-visible:outline-3 has-focus-visible:outline-link',
              choice === value ? 'bg-violet text-white shadow-sm' : 'hover:bg-ink/5',
            )}
          >
            <input
              type="radio"
              name="theme"
              value={value}
              checked={choice === value}
              onChange={() => saveTheme(value)}
              className="sr-only"
            />
            <Icon className="size-4" aria-hidden="true" />
            {t(label)}
          </label>
        ))}
      </div>
      <p className="mt-2 text-sm text-muted">Auto follows your phone&rsquo;s own light or dark setting.</p>
    </fieldset>
  )
}
