import { RelloError } from '../errors'
import type { Database } from './schema'
import { createSeed, renewSampleStories } from './seed'
import type { TextStore } from './storage'

export const DATABASE_KEY = 'rello.v1.db'
const BACKUP_KEY = 'rello.v1.unreadable'

const isDatabase = (value: unknown): value is Database => {
  if (typeof value !== 'object' || value === null) return false
  const db = value as Partial<Database>
  return (
    db.version === 1 &&
    Array.isArray(db.users) &&
    Array.isArray(db.accounts) &&
    Array.isArray(db.posts) &&
    Array.isArray(db.likes) &&
    Array.isArray(db.bookmarks) &&
    Array.isArray(db.reposts) &&
    Array.isArray(db.comments) &&
    Array.isArray(db.stories) &&
    Array.isArray(db.storyViews) &&
    Array.isArray(db.reports) &&
    typeof db.settings === 'object' &&
    typeof db.notificationsReadAt === 'object'
  )
}

export class LocalDatabase {
  constructor(
    private readonly store: TextStore,
    private readonly now: () => number,
  ) {}

  /** A fresh copy of the saved data. Changing it saves nothing; use `update`. */
  read(): Database {
    const raw = this.store.getItem(DATABASE_KEY)
    if (raw !== null) {
      try {
        const parsed: unknown = JSON.parse(raw)
        if (isDatabase(parsed)) {
          if (renewSampleStories(parsed, this.now())) this.trySave(parsed)
          return parsed
        }
      } catch {
        // Handled below: unreadable data is set aside and replaced.
      }
      try {
        this.store.setItem(BACKUP_KEY, raw)
      } catch {
        // No room for a copy. Starting again matters more.
      }
    }
    const seed = createSeed(this.now())
    this.trySave(seed)
    return seed
  }

  /** Applies a change and saves it. If `change` throws, nothing is saved. */
  update<T>(change: (db: Database) => T): T {
    const db = this.read()
    const result = change(db)
    try {
      this.store.setItem(DATABASE_KEY, JSON.stringify(db))
    } catch {
      throw new RelloError(
        'storage',
        'This browser has no room left to save that. Delete some posts or free up space.',
      )
    }
    return result
  }

  reset(): void {
    this.store.removeItem(DATABASE_KEY)
    this.store.removeItem(BACKUP_KEY)
  }

  private trySave(db: Database) {
    try {
      this.store.setItem(DATABASE_KEY, JSON.stringify(db))
    } catch {
      // Reading must keep working even when nothing can be written.
    }
  }
}
