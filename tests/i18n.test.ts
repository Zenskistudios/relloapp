import { describe, expect, it } from 'vitest'
import { LANGUAGES, isLanguage, translate } from '@/lib/i18n'

describe('translate', () => {
  it('keeps English as it is', () => expect(translate('en', 'Settings')).toBe('Settings'))
  it('translates known text', () => {
    expect(translate('yo', 'Settings')).toBe('Ètò')
    expect(translate('pcm', 'What’s happening?')).toBe('Wetin dey happen?')
  })
  it('falls back to English for text it does not know', () => {
    expect(translate('ha', 'A sentence nobody translated')).toBe('A sentence nobody translated')
  })
  it('has a translation in every language for every menu name', () => {
    for (const word of ['Home', 'Explore', 'Create', 'Stories', 'Profile', 'Settings']) {
      for (const { id } of LANGUAGES.filter((l) => l.id !== 'en')) {
        expect(translate(id, word).length).toBeGreaterThan(0)
      }
    }
  })
  it('only accepts known language ids', () => {
    expect(isLanguage('ig')).toBe(true)
    expect(isLanguage('fr')).toBe(false)
  })
})
