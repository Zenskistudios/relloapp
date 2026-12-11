import type { CategoryId, PostView } from '@/data/types'
import { CATEGORY_IDS } from '@/data/types'
import { fold } from '@/lib/search'

const HOUR = 3_600_000

export interface CategoryTrend {
  category: CategoryId
  last24: number
  /** The 24 hours before that, to say whether things are rising. */
  before: number
  lastHour: number
}

export interface AreaTrend {
  area: string
  count: number
  top: CategoryId
}

/** Several recent reports of the same kind in the same place. */
export interface Hotspot {
  area: string
  category: CategoryId
  count: number
}

export interface Trends {
  last24: number
  lastHour: number
  categories: CategoryTrend[]
  areas: AreaTrend[]
  hotspots: Hotspot[]
  words: Array<{ word: string; count: number }>
  latest: PostView[]
}

/** Kinds of post that make a "several reports" alert worth showing. */
const ALERT_CATEGORIES: readonly CategoryId[] = ['safety', 'traffic', 'power', 'weather']
const HOTSPOT_HOURS = 3
const HOTSPOT_MIN = 3

const STOP_WORDS = new Set(
  (
    'about above after again also been before being between both came come could does done down ' +
    'each even from have here into just like made make many more most much must near only other ' +
    'over said same should since some such than that their them then there these they this those ' +
    'through today very want were what when where which while will with would your abeg dey una ' +
    'wey wetin make make una this_ please people please plss pls'
  ).split(' '),
)

/** True when a post's place is the chosen place, or is inside the chosen state. */
export const inArea = (location: string | null, area: string | null | undefined) =>
  !area || (location !== null && (location === area || location.endsWith(`, ${area}`)))

function words(post: PostView): Set<string> {
  const found = new Set<string>()
  for (const word of fold(`${post.headline} ${post.body}`).split(/[^a-z]+/)) {
    if (word.length >= 4 && !STOP_WORDS.has(word)) found.add(word)
  }
  return found
}

/**
 * Reads recent posts and works out what is going on: how busy each kind of post is,
 * which places are busiest, and where several people are reporting the same thing.
 * It only counts and compares. It does not check whether a post is true.
 */
export function analyse(posts: readonly PostView[], now: number, area?: string | null): Trends {
  const scoped = posts.filter((post) => inArea(post.location, area))
  const age = (post: PostView) => now - new Date(post.createdAt).getTime()

  const recent = scoped.filter((post) => age(post) >= 0 && age(post) < 24 * HOUR)
  const earlier = scoped.filter((post) => age(post) >= 24 * HOUR && age(post) < 48 * HOUR)

  const categories = CATEGORY_IDS.map((category): CategoryTrend => {
    const mine = recent.filter((post) => post.category === category)
    return {
      category,
      last24: mine.length,
      before: earlier.filter((post) => post.category === category).length,
      lastHour: mine.filter((post) => age(post) < HOUR).length,
    }
  }).sort((a, b) => b.last24 - a.last24)

  const byArea = new Map<string, PostView[]>()
  for (const post of recent) {
    if (!post.location) continue
    byArea.set(post.location, [...(byArea.get(post.location) ?? []), post])
  }
  const areas = [...byArea.entries()]
    .map(([name, list]): AreaTrend => {
      const counts = new Map<CategoryId, number>()
      for (const post of list) counts.set(post.category, (counts.get(post.category) ?? 0) + 1)
      const [top] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0] ?? ['other']
      return { area: name, count: list.length, top: top as CategoryId }
    })
    .sort((a, b) => b.count - a.count || a.area.localeCompare(b.area))
    .slice(0, 6)

  const burst = new Map<string, Hotspot>()
  for (const post of recent) {
    if (!post.location || !ALERT_CATEGORIES.includes(post.category)) continue
    if (age(post) >= HOTSPOT_HOURS * HOUR) continue
    const key = `${post.location}|${post.category}`
    const seen = burst.get(key)
    burst.set(key, { area: post.location, category: post.category, count: (seen?.count ?? 0) + 1 })
  }
  const hotspots = [...burst.values()]
    .filter((spot) => spot.count >= HOTSPOT_MIN)
    .sort((a, b) => b.count - a.count)

  const wordCounts = new Map<string, number>()
  for (const post of recent) {
    for (const word of words(post)) wordCounts.set(word, (wordCounts.get(word) ?? 0) + 1)
  }
  const common = [...wordCounts.entries()]
    .filter(([, count]) => count >= 2)
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word))
    .slice(0, 10)

  const latest = [...recent]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5)

  return {
    last24: recent.length,
    lastHour: recent.filter((post) => age(post) < HOUR).length,
    categories,
    areas,
    hotspots,
    words: common,
    latest,
  }
}
