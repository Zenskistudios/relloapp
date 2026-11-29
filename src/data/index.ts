import { LocalDatabase } from './local/database'
import { LocalRepository } from './local/localRepository'
import {
  browserTextStore,
  indexedBlobStore,
  memoryBlobStore,
  memoryTextStore,
} from './local/storage'
import type { RelloRepository } from './repository'

export { RelloError, messageFor } from './errors'
export type { RelloRepository } from './repository'
export * from './types'

let repository: RelloRepository | null = null

/**
 * The one place that decides where data lives. To connect Supabase, build a
 * `SupabaseRepository` and return it here.
 */
function createRepository(): RelloRepository {
  const text = browserTextStore()
  const blobs = indexedBlobStore()
  const local = new LocalRepository({
    database: new LocalDatabase(text ?? memoryTextStore(), Date.now),
    media: blobs ?? memoryBlobStore(),
    persistent: text !== null && blobs !== null,
  })
  // Keep other open tabs in step.
  window.addEventListener('storage', () => local.notify())
  return local
}

/** Browser only. Screens use `useRepository` from ./provider. */
export function getRepository(): RelloRepository {
  repository ??= createRepository()
  return repository
}
