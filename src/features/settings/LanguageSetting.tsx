'use client'

import { cn } from '@/lib/cn'
import { LANGUAGES, saveLanguage, useLanguage, useT } from '@/lib/i18n'

/** Menus and main buttons in English, Pidgin, Yorùbá, Hausa or Igbo. Saved on this device only. */
export function LanguageSetting() {
  const t = useT()
  const language = useLanguage()
  return (
    <fieldset>
      <legend className="mb-2 text-lg font-bold">{t('Language')}</legend>
      <div className="card grid grid-cols-2 gap-1 p-1 sm:grid-cols-3">
        {LANGUAGES.map(({ id, name }) => (
          <label
            key={id}
            className={cn(
              'flex min-h-12 cursor-pointer items-center justify-center rounded-xl px-2 text-sm font-semibold transition',
              'has-focus-visible:outline-3 has-focus-visible:outline-link',
              language === id ? 'bg-violet text-white shadow-sm' : 'hover:bg-ink/5',
            )}
          >
            <input
              type="radio"
              name="language"
              value={id}
              checked={language === id}
              onChange={() => saveLanguage(id)}
              className="sr-only"
            />
            {name}
          </label>
        ))}
      </div>
      <p className="mt-2 text-sm text-muted">
        Menus and main buttons change. Posts stay in the language they were written in.
      </p>
    </fieldset>
  )
}
