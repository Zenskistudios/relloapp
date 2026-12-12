'use client'

import { useEffect } from 'react'
import { LANGUAGES, useLanguage } from '@/lib/i18n'

/** Tells the browser which language the page is in, for screen readers and translation tools. */
export function LanguageSync() {
  const language = useLanguage()
  useEffect(() => {
    document.documentElement.lang = LANGUAGES.find((l) => l.id === language)?.tag ?? 'en-NG'
  }, [language])
  return null
}
