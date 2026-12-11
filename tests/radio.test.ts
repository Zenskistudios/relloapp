import { describe, expect, it } from 'vitest'
import { fetchStations, parseStations } from '@/features/radio/stations'

const good = {
  stationuuid: 'a1',
  name: ' Cool  FM ',
  url_resolved: 'https://stream.example/cool.mp3',
  tags: 'pop, music,  , a-very-long-tag-that-is-too-long',
  bitrate: 128,
  state: 'Lagos',
}

describe('parseStations', () => {
  it('keeps secure, working stations and tidies them', () => {
    expect(parseStations([good])).toEqual([
      {
        id: 'a1',
        name: 'Cool FM',
        url: 'https://stream.example/cool.mp3',
        city: 'Lagos',
        tags: ['pop', 'music'],
        bitrate: 128,
      },
    ])
  })

  it('drops insecure, broken, nameless and repeated stations', () => {
    const list = parseStations([
      { ...good, url_resolved: 'http://plain.example/stream' },
      { ...good, stationuuid: 'b', name: 'Dead FM', lastcheckok: 0 },
      { ...good, stationuuid: 'c', name: '' },
      good,
      { ...good, stationuuid: 'd' },
      null,
      'nonsense',
    ])
    expect(list.map((s) => s.name)).toEqual(['Cool FM'])
  })

  it('returns nothing for an answer that is not a list', () => {
    expect(parseStations({ error: true })).toEqual([])
  })
})

describe('fetchStations', () => {
  it('tries the next directory when the first fails', async () => {
    const asked: string[] = []
    const fetcher = (async (input: RequestInfo | URL) => {
      asked.push(String(input))
      if (asked.length === 1) throw new TypeError('offline')
      return new Response(JSON.stringify([good]), { status: 200 })
    }) as typeof fetch
    const stations = await fetchStations(fetcher)
    expect(stations).toHaveLength(1)
    expect(asked).toHaveLength(2)
    expect(new Set(asked.map((u) => new URL(u).host)).size).toBe(2)
  })

  it('gives up with an error when every directory fails', async () => {
    const fetcher = (async () => new Response('no', { status: 500 })) as typeof fetch
    await expect(fetchStations(fetcher)).rejects.toThrow()
  })
})
