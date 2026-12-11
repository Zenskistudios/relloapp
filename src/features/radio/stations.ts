export interface Station {
  id: string
  name: string
  /** Always an https address, so browsers allow it on RELLO's secure pages. */
  url: string
  city: string | null
  tags: string[]
  bitrate: number | null
}

/** A public directory of radio stations. We try each address until one answers. */
const DIRECTORY = [
  'https://all.api.radio-browser.info',
  'https://de1.api.radio-browser.info',
  'https://fi1.api.radio-browser.info',
]
const PATH =
  '/json/stations/search?countrycode=NG&hidebroken=true&order=clickcount&reverse=true&limit=120'

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

/** Keeps a station only if it has a name and a secure stream address. */
function toStation(raw: unknown): Station | null {
  if (typeof raw !== 'object' || raw === null) return null
  const item = raw as Record<string, unknown>
  const name = text(item.name).replace(/\s+/g, ' ')
  const url = text(item.url_resolved) || text(item.url)
  if (!name || name.length > 60 || !/^https:\/\//i.test(url)) return null
  if (item.lastcheckok === 0) return null
  const id = text(item.stationuuid) || url
  const tags = text(item.tags)
    .split(',')
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 1 && tag.length <= 20)
    .slice(0, 3)
  const bitrate = typeof item.bitrate === 'number' && item.bitrate > 0 ? item.bitrate : null
  const city = text(item.state) || null
  return { id, name, url, city, tags, bitrate }
}

/** Turns the directory's answer into a clean list: no repeats, no broken entries. */
export function parseStations(json: unknown): Station[] {
  if (!Array.isArray(json)) return []
  const seen = new Set<string>()
  const stations: Station[] = []
  for (const raw of json) {
    const station = toStation(raw)
    if (!station) continue
    const key = station.name.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    stations.push(station)
  }
  return stations.slice(0, 60)
}

export async function fetchStations(
  fetcher: typeof fetch = fetch,
  signal?: AbortSignal,
): Promise<Station[]> {
  let failure: unknown = null
  for (const server of DIRECTORY) {
    try {
      const response = await fetcher(`${server}${PATH}`, { signal })
      if (!response.ok) throw new Error(`Directory answered ${response.status}`)
      return parseStations(await response.json())
    } catch (error) {
      if (signal?.aborted) throw error
      failure = error
    }
  }
  throw failure instanceof Error ? failure : new Error('The radio list could not be reached.')
}
