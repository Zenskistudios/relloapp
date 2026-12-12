import { categoryOf } from '@/lib/categories'
import { isKnownLocation } from '@/lib/locations'
import { LIMITS, STORY_LIFETIME_MS } from '@/lib/limits'
import { matchesLocation, matchesQuery } from '@/lib/search'
import { isExpired } from '@/lib/time'
import {
  commentError,
  displayNameError,
  mediaError,
  mediaKindOf,
  newPasswordError,
  normaliseEmail,
  normaliseUsername,
  usernameError,
  validateSignIn,
  emailError,
} from '@/lib/validation'
import {
  assertLocation,
  assertPost,
  assertProfile,
  assertReport,
  assertStory,
  invalidIf,
  missing,
  signedOut,
} from '../checks'
import { RelloError } from '../errors'
import type { AreaCount, AreaInfo, RelloRepository } from '../repository'
import {
  type Comment,
  type CommentView,
  type FeedItem,
  type MediaChange,
  type MediaRef,
  type NewMedia,
  type Notification,
  type NotificationType,
  type Post,
  type PostFilter,
  type PostInput,
  type PostView,
  type Profile,
  type ProfileInput,
  type Report,
  type ReportInput,
  type Settings,
  type SignInInput,
  type SignUpInput,
  type Story,
  type StoryGroup,
  type StoryInput,
  type User,
  type Viewer,
} from '../types'
import type { LocalDatabase } from './database'
import { hashPassword, passwordMatches } from './password'
import { defaultSettings, type Database } from './schema'
import { DEMO_USER_ID } from './seed'
import type { BlobStore } from './storage'

const LOCAL_PREFIX = 'local:'

const noEmail = () =>
  new RelloError('unsupported', 'Password reset needs the server, which is not connected yet.')

export interface LocalRepositoryOptions {
  database: LocalDatabase
  media: BlobStore
  persistent: boolean
  now?: () => number
  /** Lower only in tests; hashing is deliberately slow. */
  passwordIterations?: number
}

const newestFirst = <T extends { createdAt: string; id?: string }>(a: T, b: T) =>
  b.createdAt.localeCompare(a.createdAt) || (b.id ?? '').localeCompare(a.id ?? '')

const oldestFirst = <T extends { createdAt: string }>(a: T, b: T) =>
  a.createdAt.localeCompare(b.createdAt)

export class LocalRepository implements RelloRepository {
  readonly info: RelloRepository['info']

  private readonly database: LocalDatabase
  private readonly media: BlobStore
  private readonly now: () => number
  private readonly iterations: number
  private readonly listeners = new Set<() => void>()
  private readonly urls = new Map<string, Promise<string | null>>()

  constructor(options: LocalRepositoryOptions) {
    this.database = options.database
    this.media = options.media
    this.now = options.now ?? Date.now
    this.iterations = options.passwordIterations ?? 600_000
    this.info = { shared: false, persistent: options.persistent }
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => void this.listeners.delete(listener)
  }

  /** Also called when another tab changes the saved data. */
  notify(): void {
    for (const listener of [...this.listeners]) listener()
  }

  /* ------------------------------------------------------------ account */

  async getViewer(): Promise<Viewer | null> {
    return this.viewerIn(this.database.read())
  }

  async signUp(input: SignUpInput): Promise<Viewer> {
    invalidIf(displayNameError(input.displayName), 'displayName')
    invalidIf(usernameError(input.username), 'username')
    invalidIf(emailError(input.email), 'email')
    invalidIf(newPasswordError(input.password), 'password')

    const username = normaliseUsername(input.username)
    const email = normaliseEmail(input.email)
    // Hash before opening the data, so the change below is made in one step.
    const password = await hashPassword(input.password, this.iterations)
    const id = this.newId('user')

    return this.change((db) => {
      this.assertUsernameFree(db, username)
      if (db.accounts.some((a) => a.email === email)) {
        throw new RelloError(
          'taken',
          'There is already an account with that email. Sign in instead.',
          'email',
        )
      }
      db.users.push({
        id,
        username,
        displayName: input.displayName.trim(),
        bio: '',
        location: null,
        avatar: null,
        cover: null,
        joinedAt: this.timestamp(),
        isSample: false,
      })
      db.accounts.push({ userId: id, email, password })
      db.settings[id] = defaultSettings()
      db.session = { userId: id }
      return this.viewerIn(db)!
    })
  }

  async signIn(input: SignInInput): Promise<Viewer> {
    const errors = validateSignIn(input)
    invalidIf(errors.email, 'email')
    invalidIf(errors.password, 'password')

    const email = normaliseEmail(input.email)
    const account = this.database.read().accounts.find((a) => a.email === email)
    // The same message either way, so the form does not reveal who has an account.
    const wrong = new RelloError('bad-credentials', 'Email or password is incorrect.')
    if (!account?.password) throw wrong
    if (!(await passwordMatches(input.password, account.password))) throw wrong

    return this.change((db) => {
      if (!db.accounts.some((a) => a.userId === account.userId)) throw wrong
      db.session = { userId: account.userId }
      return this.viewerIn(db)!
    })
  }

  async signInAsDemo(): Promise<Viewer> {
    return this.change((db) => {
      if (!db.users.some((u) => u.id === DEMO_USER_ID)) {
        throw new RelloError('not-found', 'The demo account is missing. Reset the sample data.')
      }
      db.session = { userId: DEMO_USER_ID }
      return this.viewerIn(db)!
    })
  }

  async signInWithGoogle(): Promise<void> {
    throw new RelloError(
      'unsupported',
      'Google sign-in is not available in this preview. It works once RELLO is connected to its server.',
    )
  }

  finishSignIn(): Promise<Viewer | null> {
    return this.getViewer()
  }

  async requestPasswordReset(): Promise<void> {
    throw noEmail()
  }

  async setNewPassword(): Promise<void> {
    throw noEmail()
  }

  async signOut(): Promise<void> {
    this.change((db) => {
      db.session = null
    })
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    const { account } = this.requireAccountWithPassword(this.database.read())
    if (!(await passwordMatches(currentPassword, account.password!))) {
      throw new RelloError(
        'bad-credentials',
        'Your current password is incorrect.',
        'currentPassword',
      )
    }
    invalidIf(newPasswordError(newPassword), 'newPassword')
    const hashed = await hashPassword(newPassword, this.iterations)

    this.change((db) => {
      const target = db.accounts.find((a) => a.userId === account.userId)
      if (!target) throw signedOut()
      target.password = hashed
    })
  }

  async deleteAccount(password: string): Promise<void> {
    const { account } = this.requireAccountWithPassword(this.database.read())
    if (!(await passwordMatches(password, account.password!))) {
      throw new RelloError('bad-credentials', 'That password is incorrect.', 'confirmation')
    }
    const userId = account.userId

    const files = this.change((db) => {
      const user = db.users.find((u) => u.id === userId)
      if (!user) throw signedOut()

      const postIds = new Set(db.posts.filter((p) => p.authorId === userId).map((p) => p.id))
      const orphaned = [
        user.avatar,
        user.cover,
        ...db.posts.filter((p) => p.authorId === userId).map((p) => p.media),
        ...db.stories.filter((s) => s.authorId === userId).map((s) => s.media),
      ]
      const keep = <T extends { userId: string; postId: string }>(rows: T[]) =>
        rows.filter((r) => r.userId !== userId && !postIds.has(r.postId))

      db.users = db.users.filter((u) => u.id !== userId)
      db.accounts = db.accounts.filter((a) => a.userId !== userId)
      db.posts = db.posts.filter((p) => p.authorId !== userId)
      db.likes = keep(db.likes)
      db.bookmarks = keep(db.bookmarks)
      db.reposts = keep(db.reposts)
      db.comments = db.comments.filter((c) => c.authorId !== userId && !postIds.has(c.postId))
      db.stories = db.stories.filter((s) => s.authorId !== userId)
      db.storyViews = db.storyViews.filter(
        (v) => v.userId !== userId && db.stories.some((s) => s.id === v.storyId),
      )
      db.reports = db.reports.filter((r) => r.reporterId !== userId)
      delete db.settings[userId]
      delete db.notificationsReadAt[userId]
      db.session = null
      return orphaned
    })

    await this.removeFiles(files)
  }

  /* ------------------------------------------------------------- people */

  async getProfile(username: string): Promise<Profile | null> {
    const db = this.database.read()
    const name = normaliseUsername(username)
    const user = db.users.find((u) => u.username === name)
    if (!user) return null
    const viewerId = db.session?.userId ?? null
    return {
      ...this.publicUser(db, user, viewerId),
      postCount: db.posts.filter((p) => p.authorId === user.id).length,
      isViewer: user.id === viewerId,
    }
  }

  async searchPeople(query: string): Promise<User[]> {
    if (!query.trim()) return []
    const db = this.database.read()
    const viewerId = db.session?.userId ?? null
    return db.users
      .map((u) => this.publicUser(db, u, viewerId))
      .filter((u) => matchesQuery(query, [u.displayName, u.username, u.location]))
      .sort((a, b) => a.displayName.localeCompare(b.displayName))
  }

  async updateProfile(input: ProfileInput): Promise<User> {
    const before = this.requireUser(this.database.read())
    assertProfile(input, before.location)
    const username = normaliseUsername(input.username)
    this.assertUsernameFree(this.database.read(), username, before.id)

    const avatar = await this.storeChange(input.avatar, { imagesOnly: true })
    let cover: Awaited<ReturnType<LocalRepository['storeChange']>>
    try {
      cover = await this.storeChange(input.cover, { imagesOnly: true })
    } catch (error) {
      await this.removeFiles([avatar.added])
      throw error
    }

    try {
      const { user, replaced } = this.change((db) => {
        const current = this.requireUser(db)
        if (current.id !== before.id) throw signedOut()
        this.assertUsernameFree(db, username, current.id)
        const old = [
          avatar.apply === undefined ? null : current.avatar,
          cover.apply === undefined ? null : current.cover,
        ]
        Object.assign(current, {
          displayName: input.displayName.trim(),
          username,
          bio: input.bio.trim(),
          location: input.location,
          avatar: avatar.apply === undefined ? current.avatar : avatar.apply,
          cover: cover.apply === undefined ? current.cover : cover.apply,
        })
        return { user: { ...current }, replaced: old }
      })
      await this.removeFiles(replaced)
      return user
    } catch (error) {
      await this.removeFiles([avatar.added, cover.added])
      throw error
    }
  }

  async listProfileFeed(userId: string): Promise<FeedItem[]> {
    const db = this.database.read()
    const viewerId = db.session?.userId ?? null
    const user = db.users.find((u) => u.id === userId)
    if (!user) return []

    const rows: Array<{ post: Post; repostedAt: string | null }> = db.posts
      .filter((p) => p.authorId === userId)
      .map((post) => ({ post, repostedAt: null }))

    if (userId === viewerId || this.settingsFor(db, userId).privacy.showRepostsOnProfile) {
      for (const repost of db.reposts.filter((r) => r.userId === userId)) {
        const post = db.posts.find((p) => p.id === repost.postId)
        if (post) rows.push({ post, repostedAt: repost.createdAt })
      }
    }

    const at = (row: (typeof rows)[number]) => row.repostedAt ?? row.post.createdAt
    return rows
      .sort((a, b) => at(b).localeCompare(at(a)))
      .map((row) => ({ post: this.view(db, row.post, viewerId), repostedAt: row.repostedAt }))
  }

  /* -------------------------------------------------------------- posts */

  async listPosts(filter: PostFilter = {}): Promise<PostView[]> {
    const db = this.database.read()
    const viewerId = db.session?.userId ?? null
    if (filter.bookmarkedOnly && !viewerId) return []

    const saved = new Set(
      db.bookmarks.filter((b) => b.userId === viewerId).map((b) => b.postId),
    )

    return db.posts
      .filter((p) => !filter.category || p.category === filter.category)
      .filter((p) => !filter.location || matchesLocation(filter.location, p.location))
      .filter((p) => !filter.bookmarkedOnly || saved.has(p.id))
      .sort(newestFirst)
      .map((p) => this.view(db, p, viewerId))
      .filter(
        (p) =>
          !filter.query ||
          matchesQuery(filter.query, [
            p.headline,
            p.body,
            p.location,
            p.author.displayName,
            p.author.username,
            categoryOf(p.category).label,
          ]),
      )
  }

  async getPost(postId: string): Promise<PostView | null> {
    const db = this.database.read()
    const post = db.posts.find((p) => p.id === postId)
    return post ? this.view(db, post, db.session?.userId ?? null) : null
  }

  async createPost(input: PostInput): Promise<PostView> {
    const author = this.requireUser(this.database.read())
    assertPost(input, null)
    const media = await this.storeChange(input.media)

    try {
      return this.change((db) => {
        const current = this.requireUser(db)
        if (current.id !== author.id) throw signedOut()
        const post: Post = {
          id: this.newId('post'),
          authorId: current.id,
          headline: input.headline.trim(),
          body: input.body.trim(),
          category: input.category,
          location: input.location,
          media: media.apply ?? null,
          createdAt: this.timestamp(),
          editedAt: null,
        }
        db.posts.push(post)
        return this.view(db, post, current.id)
      })
    } catch (error) {
      await this.removeFiles([media.added])
      throw error
    }
  }

  async updatePost(postId: string, input: PostInput): Promise<PostView> {
    const existing = this.requireOwnPost(this.database.read(), postId)
    assertPost(input, existing.location)
    const media = await this.storeChange(input.media)

    try {
      const { view, replaced } = this.change((db) => {
        const post = this.requireOwnPost(db, postId)
        const old = media.apply === undefined ? null : post.media
        Object.assign(post, {
          headline: input.headline.trim(),
          body: input.body.trim(),
          category: input.category,
          location: input.location,
          media: media.apply === undefined ? post.media : media.apply,
          editedAt: this.timestamp(),
        })
        return { view: this.view(db, post, post.authorId), replaced: old }
      })
      await this.removeFiles([replaced])
      return view
    } catch (error) {
      await this.removeFiles([media.added])
      throw error
    }
  }

  async deletePost(postId: string): Promise<void> {
    const media = this.change((db) => {
      const post = this.requireOwnPost(db, postId)
      const other = <T extends { postId: string }>(rows: T[]) =>
        rows.filter((r) => r.postId !== postId)
      db.posts = db.posts.filter((p) => p.id !== postId)
      db.likes = other(db.likes)
      db.bookmarks = other(db.bookmarks)
      db.reposts = other(db.reposts)
      db.comments = other(db.comments)
      return post.media
    })
    await this.removeFiles([media])
  }

  async setLiked(postId: string, liked: boolean): Promise<void> {
    this.toggle('likes', postId, liked)
  }

  async setBookmarked(postId: string, bookmarked: boolean): Promise<void> {
    this.toggle('bookmarks', postId, bookmarked)
  }

  async setReposted(postId: string, reposted: boolean): Promise<void> {
    this.toggle('reposts', postId, reposted)
  }

  /* ----------------------------------------------------------- comments */

  async listComments(postId: string): Promise<CommentView[]> {
    const db = this.database.read()
    const viewerId = db.session?.userId ?? null
    const post = db.posts.find((p) => p.id === postId)
    if (!post) return []

    return db.comments
      .filter((c) => c.postId === postId)
      .sort(oldestFirst)
      .flatMap((comment) => {
        const author = db.users.find((u) => u.id === comment.authorId)
        if (!author) return []
        return [
          {
            ...comment,
            author: this.publicUser(db, author, viewerId),
            canDelete:
              viewerId !== null && (viewerId === comment.authorId || viewerId === post.authorId),
          },
        ]
      })
  }

  async addComment(postId: string, body: string): Promise<Comment> {
    return this.change((db) => {
      const user = this.requireUser(db)
      const post = db.posts.find((p) => p.id === postId)
      if (!post) throw missing('post')
      if (post.authorId !== user.id && !this.settingsFor(db, post.authorId).privacy.allowComments) {
        throw new RelloError('forbidden', 'The writer has turned comments off.')
      }
      invalidIf(commentError(body), 'body')
      const comment: Comment = {
        id: this.newId('comment'),
        postId,
        authorId: user.id,
        body: body.trim(),
        createdAt: this.timestamp(),
      }
      db.comments.push(comment)
      return comment
    })
  }

  async deleteComment(commentId: string): Promise<void> {
    this.change((db) => {
      const user = this.requireUser(db)
      const comment = db.comments.find((c) => c.id === commentId)
      if (!comment) throw missing('comment')
      const post = db.posts.find((p) => p.id === comment.postId)
      if (comment.authorId !== user.id && post?.authorId !== user.id) {
        throw new RelloError('forbidden', 'You cannot delete that comment.')
      }
      db.comments = db.comments.filter((c) => c.id !== commentId)
    })
  }

  /* ------------------------------------------------------------ stories */

  async listStoryGroups(): Promise<StoryGroup[]> {
    const db = this.database.read()
    const viewerId = db.session?.userId ?? null
    const now = this.now()
    const seen = new Set(
      db.storyViews.filter((v) => v.userId === viewerId).map((v) => v.storyId),
    )
    const groups = new Map<string, StoryGroup>()

    for (const story of [...db.stories].sort(oldestFirst)) {
      if (isExpired(story.expiresAt, now)) continue
      const author = db.users.find((u) => u.id === story.authorId)
      if (!author) continue
      const isAuthor = story.authorId === viewerId
      const view = { ...story, isAuthor, seen: seen.has(story.id) }
      const group = groups.get(author.id)
      if (group) {
        group.stories.push(view)
        group.latestAt = story.createdAt
        group.allSeen &&= view.seen
      } else {
        groups.set(author.id, {
          author: this.publicUser(db, author, viewerId),
          stories: [view],
          latestAt: story.createdAt,
          allSeen: view.seen,
        })
      }
    }

    // Yours first, then the ones you have not watched, newest first.
    const rank = (g: StoryGroup) => (g.author.id === viewerId ? 0 : g.allSeen ? 2 : 1)
    return [...groups.values()].sort(
      (a, b) => rank(a) - rank(b) || b.latestAt.localeCompare(a.latestAt),
    )
  }

  async addStory(input: StoryInput): Promise<Story> {
    const author = this.requireUser(this.database.read())
    assertStory(input)
    const media = input.media ? await this.storeFile(input.media) : null

    try {
      const { story, expired } = this.change((db) => {
        const current = this.requireUser(db)
        if (current.id !== author.id) throw signedOut()
        const now = this.now()
        // Clear away this person's finished stories while we are here.
        const gone = db.stories.filter(
          (s) => s.authorId === current.id && isExpired(s.expiresAt, now),
        )
        const goneIds = new Set(gone.map((s) => s.id))
        db.stories = db.stories.filter((s) => !goneIds.has(s.id))
        db.storyViews = db.storyViews.filter((v) => !goneIds.has(v.storyId))

        const created: Story = {
          id: this.newId('story'),
          authorId: current.id,
          text: input.text.trim(),
          category: input.category,
          location: input.location,
          media,
          createdAt: new Date(now).toISOString(),
          expiresAt: new Date(now + STORY_LIFETIME_MS).toISOString(),
        }
        db.stories.push(created)
        return { story: created, expired: gone.map((s) => s.media) }
      })
      await this.removeFiles(expired)
      return story
    } catch (error) {
      await this.removeFiles([media])
      throw error
    }
  }

  async deleteStory(storyId: string): Promise<void> {
    const media = this.change((db) => {
      const user = this.requireUser(db)
      const story = db.stories.find((s) => s.id === storyId)
      if (!story) throw missing('story')
      if (story.authorId !== user.id) {
        throw new RelloError('forbidden', 'You can only delete your own stories.')
      }
      db.stories = db.stories.filter((s) => s.id !== storyId)
      db.storyViews = db.storyViews.filter((v) => v.storyId !== storyId)
      return story.media
    })
    await this.removeFiles([media])
  }

  async markStorySeen(storyId: string): Promise<void> {
    const db = this.database.read()
    const userId = db.session?.userId
    const known = db.stories.some((s) => s.id === storyId)
    const already = db.storyViews.some((v) => v.userId === userId && v.storyId === storyId)
    if (!userId || !known || already) return
    this.change((next) => {
      next.storyViews.push({ userId, storyId })
    })
  }

  /* ------------------------------------------------------------ reports */

  async submitReport(input: ReportInput): Promise<void> {
    this.change((db) => {
      const user = this.requireUser(db)
      const { type, id } = input.target
      const target =
        type === 'post' ? db.posts.find((p) => p.id === id) : db.stories.find((s) => s.id === id)
      if (!target) throw missing(type)
      if (target.authorId === user.id) {
        throw new RelloError('forbidden', `You cannot report your own ${type}. You can delete it.`)
      }
      assertReport(input)
      if (db.reports.some((r) => r.reporterId === user.id && r.target.id === id)) {
        throw new RelloError('taken', `You have already reported this ${type}.`)
      }
      db.reports.push({
        id: this.newId('report'),
        reporterId: user.id,
        target: { type, id },
        reason: input.reason,
        details: input.details.trim(),
        createdAt: this.timestamp(),
      })
    })
  }

  async listMyReports(): Promise<Report[]> {
    const db = this.database.read()
    const userId = db.session?.userId
    return db.reports.filter((r) => r.reporterId === userId).sort(newestFirst)
  }

  /* ------------------------------------------ settings and notifications */

  async getSettings(): Promise<Settings> {
    const db = this.database.read()
    return this.settingsFor(db, this.requireUser(db).id)
  }

  async getArea(area: string): Promise<AreaInfo> {
    const db = this.database.read()
    const viewerId = db.session?.userId ?? null
    const rows = (db.areas ?? []).filter((m) => m.area === area)
    return { members: rows.length, joined: rows.some((m) => m.userId === viewerId) }
  }

  async listAreaCounts(): Promise<AreaCount[]> {
    const counts = new Map<string, number>()
    for (const { area } of this.database.read().areas ?? []) counts.set(area, (counts.get(area) ?? 0) + 1)
    return [...counts].map(([area, members]) => ({ area, members })).sort((a, b) => b.members - a.members)
  }

  async listMyAreas(): Promise<string[]> {
    const db = this.database.read()
    const viewerId = db.session?.userId
    return (db.areas ?? []).filter((m) => m.userId === viewerId).map((m) => m.area)
  }

  async joinArea(area: string): Promise<void> {
    this.change((db) => {
      const user = this.requireUser(db)
      if (!isKnownLocation(area)) throw new RelloError('invalid', 'That is not an area we know.')
      const mine = (db.areas ??= []).filter((m) => m.userId === user.id)
      if (mine.some((m) => m.area === area)) return
      if (mine.length >= 20) throw new RelloError('invalid', 'You can join up to 20 areas. Leave one first.')
      db.areas.push({ userId: user.id, area })
    })
  }

  async leaveArea(area: string): Promise<void> {
    this.change((db) => {
      const user = this.requireUser(db)
      db.areas = (db.areas ?? []).filter((m) => !(m.userId === user.id && m.area === area))
    })
  }

  async savePushSubscription(): Promise<void> {
    throw new RelloError('unsupported', 'Phone alerts need the server, which is not connected yet.')
  }

  async removePushSubscription(): Promise<void> {
    // Nothing is ever saved in the preview.
  }

  async updateSettings(settings: Settings): Promise<Settings> {
    return this.change((db) => {
      const user = this.requireUser(db)
      assertLocation(
        settings.defaultLocation,
        this.settingsFor(db, user.id).defaultLocation,
      )
      const { privacy, notifications } = settings
      const saved: Settings = {
        defaultLocation: settings.defaultLocation,
        privacy: {
          showLocationOnProfile: Boolean(privacy.showLocationOnProfile),
          showRepostsOnProfile: Boolean(privacy.showRepostsOnProfile),
          allowComments: Boolean(privacy.allowComments),
        },
        notifications: {
          likes: Boolean(notifications.likes),
          comments: Boolean(notifications.comments),
          reposts: Boolean(notifications.reposts),
        },
      }
      db.settings[user.id] = saved
      return saved
    })
  }

  async listNotifications(): Promise<Notification[]> {
    const db = this.database.read()
    const userId = db.session?.userId
    if (!userId) return []
    const wanted = this.settingsFor(db, userId).notifications
    const readAt = db.notificationsReadAt[userId] ?? ''
    const mine = new Map(db.posts.filter((p) => p.authorId === userId).map((p) => [p.id, p]))

    const events: Array<{
      type: NotificationType
      id: string
      actorId: string
      postId: string
      createdAt: string
    }> = []
    const from = (
      type: NotificationType,
      rows: Array<{ postId: string; createdAt: string; actorId: string }>,
    ) => {
      for (const row of rows) {
        if (!mine.has(row.postId) || row.actorId === userId) continue
        events.push({ type, id: `${type}:${row.actorId}:${row.postId}:${row.createdAt}`, ...row })
      }
    }
    if (wanted.likes) from('like', db.likes.map((r) => ({ ...r, actorId: r.userId })))
    if (wanted.reposts) from('repost', db.reposts.map((r) => ({ ...r, actorId: r.userId })))
    if (wanted.comments) from('comment', db.comments.map((r) => ({ ...r, actorId: r.authorId })))

    return events.sort(newestFirst).flatMap((event) => {
      const actor = db.users.find((u) => u.id === event.actorId)
      const post = mine.get(event.postId)
      if (!actor || !post) return []
      return [
        {
          id: event.id,
          type: event.type,
          actor: this.publicUser(db, actor, userId),
          postId: post.id,
          postSummary: post.headline || post.body.slice(0, 80),
          createdAt: event.createdAt,
          unread: event.createdAt > readAt,
        },
      ]
    })
  }

  async markNotificationsRead(): Promise<void> {
    this.change((db) => {
      const user = this.requireUser(db)
      db.notificationsReadAt[user.id] = this.timestamp()
    })
  }

  /* -------------------------------------------------------------- media */

  resolveMediaUrl(src: string): Promise<string | null> {
    if (!src.startsWith(LOCAL_PREFIX)) return Promise.resolve(src)
    const id = src.slice(LOCAL_PREFIX.length)
    let url = this.urls.get(id)
    if (!url) {
      url = this.media.get(id).then(
        (blob) => (blob ? URL.createObjectURL(blob) : null),
        () => null,
      )
      this.urls.set(id, url)
    }
    return url
  }

  async reset(): Promise<void> {
    await this.media.clear().catch(() => undefined)
    for (const url of this.urls.values()) {
      void url.then((value) => value && URL.revokeObjectURL(value))
    }
    this.urls.clear()
    this.database.reset()
    this.notify()
  }

  /* ------------------------------------------------------------ helpers */

  private change<T>(apply: (db: Database) => T): T {
    const result = this.database.update(apply)
    this.notify()
    return result
  }

  private timestamp = () => new Date(this.now()).toISOString()

  private newId = (kind: string) => `${kind}-${crypto.randomUUID()}`

  private viewerIn(db: Database): Viewer | null {
    const userId = db.session?.userId
    const user = db.users.find((u) => u.id === userId)
    const account = db.accounts.find((a) => a.userId === userId)
    if (!user || !account) return null
    return {
      user,
      email: account.email,
      isDemo: user.id === DEMO_USER_ID,
      hasPassword: account.password !== null,
    }
  }

  private requireUser(db: Database): User {
    const viewer = this.viewerIn(db)
    if (!viewer) throw signedOut()
    return viewer.user
  }

  private requireAccountWithPassword(db: Database) {
    const user = this.requireUser(db)
    const account = db.accounts.find((a) => a.userId === user.id)!
    if (!account.password) {
      throw new RelloError(
        'forbidden',
        'The shared demo account has no password. Create your own account to use this.',
      )
    }
    return { user, account }
  }

  private requireOwnPost(db: Database, postId: string): Post {
    const user = this.requireUser(db)
    const post = db.posts.find((p) => p.id === postId)
    if (!post) throw missing('post')
    if (post.authorId !== user.id) {
      throw new RelloError('forbidden', 'You can only change your own posts.')
    }
    return post
  }

  private settingsFor(db: Database, userId: string): Settings {
    return db.settings[userId] ?? defaultSettings()
  }

  /** What `viewerId` may see of a person. */
  private publicUser(db: Database, user: User, viewerId: string | null): User {
    if (user.id === viewerId || this.settingsFor(db, user.id).privacy.showLocationOnProfile) {
      return { ...user }
    }
    return { ...user, location: null }
  }

  private view(db: Database, post: Post, viewerId: string | null): PostView {
    const author = db.users.find((u) => u.id === post.authorId)!
    const on = <T extends { postId: string }>(rows: T[]) => rows.filter((r) => r.postId === post.id)
    const likes = on(db.likes)
    const reposts = on(db.reposts)
    return {
      ...post,
      author: this.publicUser(db, author, viewerId),
      counts: { likes: likes.length, comments: on(db.comments).length, reposts: reposts.length },
      viewer: {
        liked: likes.some((l) => l.userId === viewerId),
        bookmarked: on(db.bookmarks).some((b) => b.userId === viewerId),
        reposted: reposts.some((r) => r.userId === viewerId),
        isAuthor: post.authorId === viewerId,
      },
      allowsComments:
        post.authorId === viewerId || this.settingsFor(db, post.authorId).privacy.allowComments,
    }
  }

  private toggle(table: 'likes' | 'bookmarks' | 'reposts', postId: string, on: boolean): void {
    this.change((db) => {
      const user = this.requireUser(db)
      const post = db.posts.find((p) => p.id === postId)
      if (!post) throw missing('post')
      if (table === 'reposts' && on && post.authorId === user.id) {
        throw new RelloError('forbidden', 'You cannot repost your own post.')
      }
      const mine = (r: { userId: string; postId: string }) =>
        r.userId === user.id && r.postId === postId
      const exists = db[table].some(mine)
      if (on && !exists) {
        db[table].push({ userId: user.id, postId, createdAt: this.timestamp() })
      } else if (!on && exists) {
        db[table] = db[table].filter((r) => !mine(r))
      }
    })
  }

  private assertUsernameFree(db: Database, username: string, ownerId?: string) {
    if (db.users.some((u) => u.username === username && u.id !== ownerId)) {
      throw new RelloError('taken', 'That username is taken. Try another.', 'username')
    }
  }

  private async storeFile(
    { file, alt }: NewMedia,
    options?: { imagesOnly?: boolean },
  ): Promise<MediaRef> {
    invalidIf(mediaError(file, options), 'media')
    const id = this.newId('file')
    try {
      await this.media.put(id, file)
    } catch {
      throw new RelloError(
        'storage',
        'This browser could not save that file. Free up space or try a smaller one.',
        'media',
      )
    }
    return {
      kind: mediaKindOf(file.type)!,
      src: LOCAL_PREFIX + id,
      alt: Array.from(alt.trim()).slice(0, LIMITS.altText.max).join(''),
    }
  }

  /**
   * `apply` is the new value for the record (undefined means leave it alone) and
   * `added` is a file to remove again if saving the record fails.
   */
  private async storeChange(
    change: MediaChange,
    options?: { imagesOnly?: boolean },
  ): Promise<{ apply: MediaRef | null | undefined; added: MediaRef | null }> {
    if (change.type === 'keep') return { apply: undefined, added: null }
    if (change.type === 'remove') return { apply: null, added: null }
    const ref = await this.storeFile(change, options)
    return { apply: ref, added: ref }
  }

  private async removeFiles(refs: Array<MediaRef | null>) {
    for (const ref of refs) {
      if (!ref?.src.startsWith(LOCAL_PREFIX)) continue
      const id = ref.src.slice(LOCAL_PREFIX.length)
      const url = this.urls.get(id)
      this.urls.delete(id)
      void url?.then((value) => value && URL.revokeObjectURL(value))
      // A leftover file wastes space but breaks nothing.
      await this.media.delete(id).catch(() => undefined)
    }
  }
}
