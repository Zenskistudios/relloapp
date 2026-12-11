import { describe, expect, it } from 'vitest'
import type { PostView } from '@/data/types'
import { analyse, inArea } from '@/lib/trends'

const NOW = Date.parse('2026-12-10T12:00:00Z')
const minutesAgo = (m: number) => new Date(NOW - m * 60_000).toISOString()

let n = 0
const post = (over: Partial<PostView>): PostView =>
  ({
    id: `p${++n}`,
    headline: 'Update',
    body: '',
    category: 'other',
    location: null,
    createdAt: minutesAgo(10),
    ...over,
  }) as PostView

describe('inArea', () => {
  it('matches a place, its state, or everything', () => {
    expect(inArea('Ikeja, Lagos', null)).toBe(true)
    expect(inArea('Ikeja, Lagos', 'Lagos')).toBe(true)
    expect(inArea('Ikeja, Lagos', 'Ikeja, Lagos')).toBe(true)
    expect(inArea('Wuse, FCT Abuja', 'Lagos')).toBe(false)
    expect(inArea(null, 'Lagos')).toBe(false)
  })
})

describe('analyse', () => {
  it('counts the last hour, the last day, and the day before', () => {
    const t = analyse(
      [
        post({ category: 'traffic', createdAt: minutesAgo(5) }),
        post({ category: 'traffic', createdAt: minutesAgo(300) }),
        post({ category: 'traffic', createdAt: minutesAgo(60 * 30) }),
        post({ category: 'power', createdAt: minutesAgo(60 * 60) }),
      ],
      NOW,
    )
    expect(t.last24).toBe(2)
    expect(t.lastHour).toBe(1)
    const traffic = t.categories.find((c) => c.category === 'traffic')
    expect(traffic).toMatchObject({ last24: 2, before: 1, lastHour: 1 })
    expect(t.categories[0]?.category).toBe('traffic')
  })

  it('flags three recent reports of the same thing in the same place', () => {
    const lekki = (m: number) => post({ category: 'power', location: 'Lekki, Lagos', createdAt: minutesAgo(m) })
    const t = analyse([lekki(5), lekki(40), lekki(100), lekki(400)], NOW)
    expect(t.hotspots).toEqual([{ area: 'Lekki, Lagos', category: 'power', count: 3 }])
    expect(analyse([lekki(5), lekki(40)], NOW).hotspots).toEqual([])
  })

  it('does not raise an alert for ordinary notices', () => {
    const notice = () => post({ category: 'notice', location: 'Yaba, Lagos', createdAt: minutesAgo(5) })
    expect(analyse([notice(), notice(), notice()], NOW).hotspots).toEqual([])
  })

  it('ranks places and can be limited to one state', () => {
    const t = analyse(
      [
        post({ location: 'Ikeja, Lagos', category: 'traffic' }),
        post({ location: 'Ikeja, Lagos', category: 'traffic' }),
        post({ location: 'Wuse, FCT Abuja', category: 'safety' }),
      ],
      NOW,
    )
    expect(t.areas[0]).toEqual({ area: 'Ikeja, Lagos', count: 2, top: 'traffic' })
    const lagos = analyse(
      [post({ location: 'Ikeja, Lagos' }), post({ location: 'Wuse, FCT Abuja' })],
      NOW,
      'Lagos',
    )
    expect(lagos.last24).toBe(1)
  })

  it('finds words used in more than one post and skips filler', () => {
    const t = analyse(
      [
        post({ headline: 'Flood on Third Mainland', body: 'Please avoid the flood' }),
        post({ headline: 'Flood near Ikeja', body: 'Water is high' }),
        post({ headline: 'Lone post', body: 'Different content' }),
      ],
      NOW,
    )
    expect(t.words[0]).toEqual({ word: 'flood', count: 2 })
    expect(t.words.some((w) => w.word === 'please')).toBe(false)
  })

  it('ignores posts dated in the future and keeps the newest five', () => {
    const many = Array.from({ length: 8 }, (_, i) => post({ createdAt: minutesAgo(i + 1) }))
    const t = analyse([...many, post({ createdAt: minutesAgo(-30) })], NOW)
    expect(t.last24).toBe(8)
    expect(t.latest).toHaveLength(5)
    expect(t.latest[0]?.id).toBe(many[0]?.id)
  })
})
