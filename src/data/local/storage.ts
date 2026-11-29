/** Small wrappers around the browser's two stores, with in-memory stand-ins. */

export interface TextStore {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export interface BlobStore {
  put(id: string, blob: Blob): Promise<void>
  get(id: string): Promise<Blob | undefined>
  delete(id: string): Promise<void>
  clear(): Promise<void>
}

export function memoryTextStore(): TextStore {
  const values = new Map<string, string>()
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
    removeItem: (key) => void values.delete(key),
  }
}

export function memoryBlobStore(): BlobStore {
  const blobs = new Map<string, Blob>()
  return {
    put: async (id, blob) => void blobs.set(id, blob),
    get: async (id) => blobs.get(id),
    delete: async (id) => void blobs.delete(id),
    clear: async () => blobs.clear(),
  }
}

/** localStorage, or null when the browser blocks it. */
export function browserTextStore(): TextStore | null {
  try {
    const store = window.localStorage
    const probe = 'rello.probe'
    store.setItem(probe, '1')
    store.removeItem(probe)
    return store
  } catch {
    return null
  }
}

/** IndexedDB for photos and videos, which are too big for localStorage. */
export function indexedBlobStore(name = 'rello-media'): BlobStore | null {
  if (typeof indexedDB === 'undefined') return null
  const STORE = 'files'
  let opening: Promise<IDBDatabase> | null = null

  const open = () => {
    opening ??= new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(name, 1)
      request.onupgradeneeded = () => request.result.createObjectStore(STORE)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    }).catch((error: unknown) => {
      opening = null
      throw error
    })
    return opening
  }

  const run = async <T>(
    mode: IDBTransactionMode,
    action: (store: IDBObjectStore) => IDBRequest<T>,
  ): Promise<T> => {
    const db = await open()
    return new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(STORE, mode)
      const request = action(transaction.objectStore(STORE))
      // Resolve only once the change is really saved.
      transaction.oncomplete = () => resolve(request.result)
      transaction.onerror = () => reject(transaction.error)
      transaction.onabort = () => reject(transaction.error)
    })
  }

  return {
    put: async (id, blob) => void (await run('readwrite', (s) => s.put(blob, id))),
    get: (id) => run('readonly', (s) => s.get(id) as IDBRequest<Blob | undefined>),
    delete: async (id) => void (await run('readwrite', (s) => s.delete(id))),
    clear: async () => void (await run('readwrite', (s) => s.clear())),
  }
}
