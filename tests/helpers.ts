import { LocalDatabase } from '@/data/local/database'
import { LocalRepository } from '@/data/local/localRepository'
import { memoryBlobStore, memoryTextStore } from '@/data/local/storage'
import type { PostInput } from '@/data/types'

export const START = Date.parse('2026-11-29T09:00:00.000Z')

export function setup() {
  let time = START
  const clock = {
    now: () => time,
    advance: (ms: number) => {
      time += ms
    },
  }
  const text = memoryTextStore()
  const media = memoryBlobStore()
  const make = () =>
    new LocalRepository({
      database: new LocalDatabase(text, clock.now),
      media,
      persistent: true,
      now: clock.now,
      passwordIterations: 1000,
    })
  return { repo: make(), make, text, media, clock }
}

export const account = {
  displayName: 'Ngozi Bello',
  username: 'ngozi',
  email: 'ngozi@example.com',
  password: 'lagos2026',
}

export const post = (over: Partial<PostInput> = {}): PostInput => ({
  headline: 'Test headline',
  body: 'Something is happening on our street.',
  category: 'notice',
  location: 'Yaba, Lagos',
  media: { type: 'keep' },
  ...over,
})

export const image = (bytes = 100, type = 'image/png') =>
  new Blob([new Uint8Array(bytes)], { type })
