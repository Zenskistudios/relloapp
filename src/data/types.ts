/**
 * Every record RELLO works with. Nothing here knows how or where data is stored,
 * so the same shapes can be filled by the local store today and Supabase later.
 */

export const CATEGORY_IDS = ['safety', 'traffic', 'power', 'weather', 'notice', 'other'] as const
export type CategoryId = (typeof CATEGORY_IDS)[number]

/** ISO 8601 date and time, for example "2026-11-29T09:00:00.000Z". */
export type Timestamp = string

export type MediaKind = 'image' | 'video'

export interface MediaRef {
  kind: MediaKind
  /** A web address, or a short form only the repository that made it understands. */
  src: string
  alt: string
  credit?: { name: string; url: string }
}

export interface User {
  id: string
  username: string
  displayName: string
  bio: string
  location: string | null
  avatar: MediaRef | null
  cover: MediaRef | null
  joinedAt: Timestamp
  /** True for the made-up people that ship with the app. */
  isSample: boolean
}

/** A profile as another person is allowed to see it. */
export interface Profile extends User {
  postCount: number
  isViewer: boolean
}

export interface Viewer {
  user: User
  email: string
  /** The shared demo account has no password and cannot be deleted. */
  isDemo: boolean
  /** False for people who sign in another way, such as with Google. */
  hasPassword: boolean
}

export interface Post {
  id: string
  authorId: string
  headline: string
  body: string
  category: CategoryId
  location: string | null
  media: MediaRef | null
  createdAt: Timestamp
  editedAt: Timestamp | null
}

export interface PostView extends Post {
  author: User
  counts: { likes: number; comments: number; reposts: number }
  viewer: { liked: boolean; bookmarked: boolean; reposted: boolean; isAuthor: boolean }
  allowsComments: boolean
}

/** One row on a profile: a person's own post, or a post they reposted. */
export interface FeedItem {
  post: PostView
  /** Set when this row is on the profile because of a repost. */
  repostedAt: Timestamp | null
}

export interface Like {
  userId: string
  postId: string
  createdAt: Timestamp
}

export interface Bookmark {
  userId: string
  postId: string
  createdAt: Timestamp
}

export interface Repost {
  userId: string
  postId: string
  createdAt: Timestamp
}

export interface Comment {
  id: string
  postId: string
  authorId: string
  body: string
  createdAt: Timestamp
}

export interface CommentView extends Comment {
  author: User
  /** The comment's writer, or the writer of the post it is under. */
  canDelete: boolean
}

export interface Story {
  id: string
  authorId: string
  text: string
  /** Colours a story that has no photo or video. */
  category: CategoryId
  location: string | null
  media: MediaRef | null
  createdAt: Timestamp
  expiresAt: Timestamp
}

export interface StoryView extends Story {
  seen: boolean
  isAuthor: boolean
}

export interface StoryGroup {
  author: User
  /** Oldest first, the order they are watched in. Never empty. */
  stories: StoryView[]
  latestAt: Timestamp
  allSeen: boolean
}

export const REPORT_REASONS = [
  'false-information',
  'harm-or-danger',
  'hate-or-harassment',
  'private-information',
  'spam-or-scam',
  'other',
] as const
export type ReportReason = (typeof REPORT_REASONS)[number]

export interface Report {
  id: string
  reporterId: string
  target: { type: 'post' | 'story'; id: string }
  reason: ReportReason
  details: string
  createdAt: Timestamp
}

export interface Settings {
  /** Filled in for you when you write a new post. */
  defaultLocation: string | null
  privacy: {
    showLocationOnProfile: boolean
    showRepostsOnProfile: boolean
    allowComments: boolean
  }
  notifications: {
    likes: boolean
    comments: boolean
    reposts: boolean
  }
}

export type NotificationType = 'like' | 'comment' | 'repost'

export interface Notification {
  id: string
  type: NotificationType
  actor: User
  postId: string
  /** The headline or first words of the post. */
  postSummary: string
  createdAt: Timestamp
  unread: boolean
}

/* ---------------------------------------------------------------- inputs */

/** A file the person has just chosen, not saved anywhere yet. */
export interface NewMedia {
  file: Blob
  alt: string
}

/** What to do with a picture when saving: keep it, remove it, or replace it. */
export type MediaChange = { type: 'keep' } | { type: 'remove' } | ({ type: 'new' } & NewMedia)

export interface SignUpInput {
  displayName: string
  username: string
  email: string
  password: string
}

export interface SignInInput {
  email: string
  password: string
}

export interface PostInput {
  headline: string
  body: string
  category: CategoryId
  location: string | null
  media: MediaChange
}

export interface StoryInput {
  text: string
  category: CategoryId
  location: string | null
  media: NewMedia | null
}

export interface ProfileInput {
  displayName: string
  username: string
  bio: string
  location: string | null
  avatar: MediaChange
  cover: MediaChange
}

export interface ReportInput {
  target: Report['target']
  reason: ReportReason
  details: string
}

export interface PostFilter {
  category?: CategoryId | null
  location?: string | null
  query?: string
  /** Only the signed-in person's saved posts. */
  bookmarkedOnly?: boolean
}
