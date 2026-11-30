import { createClient } from '@supabase/supabase-js'
import { EMAIL_SIGN_IN, SUPABASE } from '@/lib/backend'
import { LocalDatabase } from './local/database'
import { LocalRepository } from './local/localRepository'
import {
  browserTextStore,
  indexedBlobStore,
  memoryBlobStore,
  memoryTextStore,
} from './local/storage'
import type { RelloRepository } from './repository'
import { prepareFile } from './supabase/prepare'
import { SupabaseRepository } from './supabase/supabaseRepository'

export { RelloError, messageFor } from './errors'
export type { RelloRepository } from './repository'
export * from './types'

let repository: RelloRepository | null = null

const REFRESH_AFTER_MS = 30_000

function createShared(server: { url: string; key: string }): RelloRepository {
  const shared = new SupabaseRepository({
    client: createClient(server.url, server.key, { auth: { flowType: 'pkce' } }),
    emailSignIn: EMAIL_SIGN_IN,
    origin: window.location.origin,
    prepare: prepareFile,
  })
  // Show what others have posted when someone comes back to the page.
  let refreshed = Date.now()
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return
    if (Date.now() - refreshed < REFRESH_AFTER_MS) return
    refreshed = Date.now()
    shared.notify()
  })
  return shared
}

function createLocal(): RelloRepository {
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

/** The one place that decides where data lives. */
const createRepository = () => (SUPABASE ? createShared(SUPABASE) : createLocal())

/** Browser only. Screens use `useRepository` from ./hooks. */
export function getRepository(): RelloRepository {
  repository ??= createRepository()
  return repository
}
