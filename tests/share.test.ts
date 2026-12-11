import { describe, expect, it } from 'vitest'
import { shareTitle, whatsappUrl } from '@/lib/share'

describe('shareTitle', () => {
  it('uses the headline, or the start of the post when there is none', () => {
    expect(shareTitle({ headline: '  Flood on the road ', body: 'x' })).toBe('Flood on the road')
    expect(shareTitle({ headline: '', body: 'Short   note\nhere' })).toBe('Short note here')
    const long = shareTitle({ headline: '', body: 'a'.repeat(200) })
    expect(long).toHaveLength(88)
    expect(long.endsWith('…')).toBe(true)
  })
})

describe('whatsappUrl', () => {
  it('builds a WhatsApp link that carries the title and the post address', () => {
    const url = new URL(whatsappUrl('https://smallbiztoolkitech.com', { id: 'p 1', headline: 'Heavy traffic & rain', body: '' }))
    expect(url.origin + url.pathname).toBe('https://wa.me/')
    const text = url.searchParams.get('text')!
    expect(text).toContain('Heavy traffic & rain')
    expect(text).toContain('https://smallbiztoolkitech.com/post?id=p%201')
    expect(text).toContain('Shared from RELLO')
  })
})
