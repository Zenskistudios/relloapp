import type {
  Bookmark,
  Comment,
  Like,
  Post,
  Report,
  Repost,
  Settings,
  Story,
  User,
} from '../types'
import type { PasswordHash } from './password'

export interface Account {
  userId: string
  email: string
  /** Null only for the demo account. */
  password: PasswordHash | null
}

/** Everything the local store keeps, saved as one document. */
export interface Database {
  version: 1
  users: User[]
  accounts: Account[]
  session: { userId: string } | null
  posts: Post[]
  likes: Like[]
  bookmarks: Bookmark[]
  /** Added later, so older saved copies do not have it. */
  areas?: Array<{ userId: string; area: string }>
  reposts: Repost[]
  comments: Comment[]
  stories: Story[]
  storyViews: Array<{ userId: string; storyId: string }>
  reports: Report[]
  settings: Record<string, Settings>
  notificationsReadAt: Record<string, string>
}

export const defaultSettings = (): Settings => ({
  defaultLocation: null,
  privacy: { showLocationOnProfile: true, showRepostsOnProfile: true, allowComments: true },
  notifications: { likes: true, comments: true, reposts: true },
})
