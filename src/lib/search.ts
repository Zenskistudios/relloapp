/** Lower case with accents removed, so "Yoruba" finds "Yorùbá". */
export const fold = (value: string) =>
  value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/** True when every word of the query appears somewhere in the text fields. */
export function matchesQuery(query: string, fields: Array<string | null | undefined>): boolean {
  const words = fold(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return true
  const text = fold(fields.filter(Boolean).join(' '))
  return words.every((word) => text.includes(word.replace(/^@/, '')))
}

/** A filter can name one place ("Ikeja, Lagos") or a whole state ("Lagos"). */
export const matchesLocation = (filter: string, location: string | null) =>
  location !== null && (location === filter || location.endsWith(`, ${filter}`))
