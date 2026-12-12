import type { SupabaseClient, User as AuthUser } from '@supabase/supabase-js'
import { LIMITS } from '@/lib/limits'
import {
  commentError,
  displayNameError,
  emailError,
  mediaError,
  mediaKindOf,
  newPasswordError,
  normaliseEmail,
  normaliseUsername,
  usernameError,
  validateSignIn,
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
import type {
  AreaCount,
  AreaInfo,
  PushSubscriptionInput,
  RelloRepository,
} from '../repository'
import type {
  Comment,
  CommentView,
  FeedItem,
  MediaChange,
  MediaKind,
  NewMedia,
  Notification,
  PostFilter,
  PostInput,
  PostView,
  Profile,
  ProfileInput,
  Report,
  ReportInput,
  Settings,
  SignInInput,
  SignUpInput,
  Story,
  StoryGroup,
  StoryInput,
  User,
  Viewer,
} from '../types'
import { authError, databaseError, unreachable, uploadError } from './errors'

export interface SupabaseRepositoryOptions {
  client: SupabaseClient
  /** Whether email and password accounts are switched on. */
  emailSignIn: boolean
  /** The site's own address, for links that bring people back. */
  origin: string
  /** Removes hidden details from a file before it is uploaded. */
  prepare: (file: Blob) => Promise<Blob>
}

const BUCKET = 'media'
const MEDIA_PREFIX = 'media:'

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const TIME_FIELDS = new Set([
  'createdAt',
  'editedAt',
  'joinedAt',
  'expiresAt',
  'latestAt',
  'repostedAt',
])

/** Writes every date the way the rest of the app does. */
function tidy<T>(value: T): T {
  if (Array.isArray(value)) return value.map(tidy) as T
  if (value === null || typeof value !== 'object') return value
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      TIME_FIELDS.has(key) && typeof item === 'string' ? new Date(item).toISOString() : tidy(item),
    ]),
  ) as T
}

interface Upload {
  path: string
  kind: MediaKind
  alt: string
}

export class SupabaseRepository implements RelloRepository {
  readonly info: RelloRepository['info'] = { shared: true, persistent: true }

  private readonly client: SupabaseClient
  private readonly origin: string
  private readonly emailSignIn: boolean
  private readonly prepare: SupabaseRepositoryOptions['prepare']
  private readonly listeners = new Set<() => void>()
  /** Stories already marked as watched, so it is sent once. */
  private readonly watched = new Set<string>()
  private viewer: Promise<Viewer | null> | null = null
  private userId: string | null | undefined

  constructor(options: SupabaseRepositoryOptions) {
    this.client = options.client
    this.origin = options.origin
    this.prepare = options.prepare
    this.emailSignIn = options.emailSignIn

    this.client.auth.onAuthStateChange((_event, session) => {
      const id = session?.user.id ?? null
      const before = this.userId
      this.userId = id
      if (before === undefined || before === id) return
      this.viewer = null
      this.watched.clear()
      // Calling Supabase from inside this callback can lock it up, so wait a turn.
      setTimeout(() => this.notify(), 0)
    })
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => void this.listeners.delete(listener)
  }

  /** Makes every screen read again. */
  notify(): void {
    this.viewer = null
    for (const listener of [...this.listeners]) listener()
  }

  /* ------------------------------------------------------------ account */

  getViewer(): Promise<Viewer | null> {
    if (!this.viewer) {
      const pending = this.loadViewer()
      this.viewer = pending
      // A failure is not remembered: the next question asks again.
      pending.catch(() => {
        if (this.viewer === pending) this.viewer = null
      })
    }
    return this.viewer
  }

  async signUp(input: SignUpInput): Promise<Viewer | null> {
    this.assertEmailSignIn()
    invalidIf(displayNameError(input.displayName), 'displayName')
    invalidIf(usernameError(input.username), 'username')
    invalidIf(emailError(input.email), 'email')
    invalidIf(newPasswordError(input.password), 'password')
    const username = normaliseUsername(input.username)
    await this.assertUsernameFree(username)

    const { data, error } = await this.client.auth.signUp({
      email: normaliseEmail(input.email),
      password: input.password,
      options: {
        data: { full_name: input.displayName.trim(), username },
        emailRedirectTo: `${this.origin}/auth/callback`,
      },
    })
    if (error) throw authError(error)
    if (!data.session) return null
    this.notify()
    return this.requireViewer()
  }

  async signIn(input: SignInInput): Promise<Viewer> {
    this.assertEmailSignIn()
    const errors = validateSignIn(input)
    invalidIf(errors.email, 'email')
    invalidIf(errors.password, 'password')

    const { error } = await this.client.auth.signInWithPassword({
      email: normaliseEmail(input.email),
      password: input.password,
    })
    if (error) throw authError(error)
    this.notify()
    return this.requireViewer()
  }

  async signInAsDemo(): Promise<Viewer> {
    throw new RelloError('unsupported', 'There is no demo account.')
  }

  async signInWithGoogle(): Promise<void> {
    const { error } = await this.client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${this.origin}/auth/callback` },
    })
    if (error) throw authError(error)
  }

  finishSignIn(): Promise<Viewer | null> {
    // Reading the session waits until the client has finished with the address bar.
    this.viewer = null
    return this.getViewer()
  }

  async requestPasswordReset(email: string): Promise<void> {
    this.assertEmailSignIn()
    invalidIf(emailError(email), 'email')
    const { error } = await this.client.auth.resetPasswordForEmail(normaliseEmail(email), {
      redirectTo: `${this.origin}/reset-password`,
    })
    if (error) throw authError(error)
  }

  async setNewPassword(password: string): Promise<void> {
    await this.requireViewer()
    invalidIf(newPasswordError(password), 'newPassword')
    const { error } = await this.client.auth.updateUser({ password })
    if (error) throw authError(error)
    this.notify()
  }

  async signOut(): Promise<void> {
    // 'local' signs out this device only, not the person's other phones.
    const { error } = await this.client.auth.signOut({ scope: 'local' })
    if (error) throw authError(error)
    this.notify()
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    const viewer = await this.requireViewer()
    if (!viewer.hasPassword) {
      throw new RelloError('forbidden', 'You sign in with Google, so there is no password to change.')
    }
    invalidIf(newPasswordError(newPassword), 'newPassword')
    await this.checkPassword(viewer.email, currentPassword, 'currentPassword')
    const { error } = await this.client.auth.updateUser({ password: newPassword })
    if (error) throw authError(error)
    this.notify()
  }

  async deleteAccount(confirmation: string): Promise<void> {
    const viewer = await this.requireViewer()
    if (viewer.hasPassword) {
      await this.checkPassword(viewer.email, confirmation, 'confirmation')
    } else if (normaliseUsername(confirmation) !== viewer.user.username) {
      throw new RelloError('invalid', 'That is not your username.', 'confirmation')
    }
    // Posts and files go first, while there is still an account allowed to
    // remove them. This also stops here if the account may not be closed.
    const removeContent = () => this.call<string[]>('app_remove_my_content')
    await this.removeFiles(await removeContent())
    // Never close the account while one of its files is still public.
    if ((await removeContent()).length > 0) {
      this.notify()
      throw new RelloError(
        'storage',
        'Some of your files could not be removed, so your account is still open. Try again.',
      )
    }
    await this.call('app_delete_account')
    // The account is gone, so only this device's copy of the sign-in is left.
    await this.client.auth.signOut({ scope: 'local' }).catch(() => undefined)
    this.notify()
  }

  /* ------------------------------------------------------------- people */

  async getProfile(username: string): Promise<Profile | null> {
    return this.call<Profile | null>('app_profile', { p_username: normaliseUsername(username) })
  }

  async searchPeople(query: string): Promise<User[]> {
    if (!query.trim()) return []
    return this.call<User[]>('app_search_people', { p_query: query })
  }

  async updateProfile(input: ProfileInput): Promise<User> {
    const { user: before } = await this.requireViewer()
    assertProfile(input, before.location)
    const username = normaliseUsername(input.username)
    await this.assertUsernameFree(username)

    return this.withUploads(async (upload) => {
      const avatar = await upload(input.avatar, { imagesOnly: true })
      const cover = await upload(input.cover, { imagesOnly: true })
      const saved = await this.call<{ user: User; removed: string[] }>('app_update_profile', {
        p_display_name: input.displayName.trim(),
        p_username: username,
        p_bio: input.bio.trim(),
        p_location: input.location ?? '',
        p_avatar_change: input.avatar.type,
        p_avatar_path: avatar?.path ?? null,
        p_cover_change: input.cover.type,
        p_cover_path: cover?.path ?? null,
      })
      await this.removeFiles(saved.removed)
      this.notify()
      return saved.user
    })
  }

  async listProfileFeed(userId: string): Promise<FeedItem[]> {
    if (!UUID.test(userId)) return []
    return this.call<FeedItem[]>('app_profile_feed', { p_user: userId })
  }

  /* -------------------------------------------------------------- posts */

  async listPosts(filter: PostFilter = {}): Promise<PostView[]> {
    return this.call<PostView[]>('app_posts', {
      p_category: filter.category ?? null,
      p_location: filter.location ?? null,
      p_query: filter.query ?? null,
      p_bookmarked_only: filter.bookmarkedOnly ?? false,
    })
  }

  async getPost(postId: string): Promise<PostView | null> {
    if (!UUID.test(postId)) return null
    return this.call<PostView | null>('app_post', { p_id: postId })
  }

  async createPost(input: PostInput): Promise<PostView> {
    await this.requireViewer()
    assertPost(input, null)

    return this.withUploads(async (upload) => {
      const media = await upload(input.media)
      const post = await this.call<PostView>('app_create_post', {
        p_headline: input.headline.trim(),
        p_body: input.body.trim(),
        p_category: input.category,
        p_location: input.location ?? '',
        p_media_path: media?.path ?? null,
        p_media_kind: media?.kind ?? null,
        p_media_alt: media?.alt ?? '',
      })
      this.notify()
      return post
    })
  }

  async updatePost(postId: string, input: PostInput): Promise<PostView> {
    await this.requireViewer()
    const existing = await this.getPost(postId)
    if (!existing) throw missing('post')
    if (!existing.viewer.isAuthor) {
      throw new RelloError('forbidden', 'You can only change your own posts.')
    }
    assertPost(input, existing.location)

    return this.withUploads(async (upload) => {
      const media = await upload(input.media)
      const saved = await this.call<{ post: PostView; removed: string[] }>('app_update_post', {
        p_id: postId,
        p_headline: input.headline.trim(),
        p_body: input.body.trim(),
        p_category: input.category,
        p_location: input.location ?? '',
        p_media_change: input.media.type,
        p_media_path: media?.path ?? null,
        p_media_kind: media?.kind ?? null,
        p_media_alt: media?.alt ?? '',
      })
      await this.removeFiles(saved.removed)
      this.notify()
      return saved.post
    })
  }

  async deletePost(postId: string): Promise<void> {
    await this.requireViewer()
    if (!UUID.test(postId)) throw missing('post')
    await this.removeFiles(await this.call<string[]>('app_delete_post', { p_id: postId }))
    this.notify()
  }

  setLiked(postId: string, liked: boolean): Promise<void> {
    return this.toggle('app_set_liked', postId, liked)
  }

  setBookmarked(postId: string, bookmarked: boolean): Promise<void> {
    return this.toggle('app_set_bookmarked', postId, bookmarked)
  }

  setReposted(postId: string, reposted: boolean): Promise<void> {
    return this.toggle('app_set_reposted', postId, reposted)
  }

  /* ----------------------------------------------------------- comments */

  async listComments(postId: string): Promise<CommentView[]> {
    if (!UUID.test(postId)) return []
    return this.call<CommentView[]>('app_comments', { p_post: postId })
  }

  async addComment(postId: string, body: string): Promise<Comment> {
    await this.requireViewer()
    if (!UUID.test(postId)) throw missing('post')
    invalidIf(commentError(body), 'body')
    const comment = await this.call<Comment>('app_add_comment', {
      p_post: postId,
      p_body: body.trim(),
    })
    this.notify()
    return comment
  }

  async deleteComment(commentId: string): Promise<void> {
    await this.requireViewer()
    if (!UUID.test(commentId)) throw missing('comment')
    await this.call('app_delete_comment', { p_id: commentId })
    this.notify()
  }

  /* ------------------------------------------------------------ stories */

  async listStoryGroups(): Promise<StoryGroup[]> {
    return this.call<StoryGroup[]>('app_story_groups')
  }

  async addStory(input: StoryInput): Promise<Story> {
    await this.requireViewer()
    assertStory(input)
    // Clear away this person's finished stories while we are here.
    await this.call<string[]>('app_clear_expired_stories').then(
      (files) => this.removeFiles(files),
      () => undefined,
    )

    return this.withUploads(async (upload) => {
      const media = await upload(input.media ? { type: 'new', ...input.media } : { type: 'remove' })
      const story = await this.call<Story>('app_add_story', {
        p_text: input.text.trim(),
        p_category: input.category,
        p_location: input.location ?? '',
        p_media_path: media?.path ?? null,
        p_media_kind: media?.kind ?? null,
        p_media_alt: media?.alt ?? '',
      })
      this.notify()
      return story
    })
  }

  async deleteStory(storyId: string): Promise<void> {
    await this.requireViewer()
    if (!UUID.test(storyId)) throw missing('story')
    await this.removeFiles(await this.call<string[]>('app_delete_story', { p_id: storyId }))
    this.notify()
  }

  async markStorySeen(storyId: string): Promise<void> {
    if (!UUID.test(storyId) || this.watched.has(storyId) || !(await this.getViewer())) return
    this.watched.add(storyId)
    try {
      await this.call('app_mark_story_seen', { p_id: storyId })
    } catch (error) {
      this.watched.delete(storyId)
      throw error
    }
    this.notify()
  }

  /* ------------------------------------------------------------ reports */

  async submitReport(input: ReportInput): Promise<void> {
    await this.requireViewer()
    if (!UUID.test(input.target.id)) throw missing(input.target.type)
    assertReport(input)
    await this.call('app_report', {
      p_type: input.target.type,
      p_id: input.target.id,
      p_reason: input.reason,
      p_details: input.details.trim(),
    })
    this.notify()
  }

  async listMyReports(): Promise<Report[]> {
    if (!(await this.getViewer())) return []
    return this.call<Report[]>('app_my_reports')
  }

  /* ------------------------------------------ settings and notifications */

  async getSettings(): Promise<Settings> {
    await this.requireViewer()
    return this.call<Settings>('app_settings')
  }

  async getArea(area: string): Promise<AreaInfo> {
    return (await this.call('app_area', { p_area: area })) as AreaInfo
  }

  async listAreaCounts(): Promise<AreaCount[]> {
    return (await this.call('app_area_counts')) as AreaCount[]
  }

  async listMyAreas(): Promise<string[]> {
    return (await this.call('app_my_areas')) as string[]
  }

  async joinArea(area: string): Promise<void> {
    await this.call('app_join_area', { p_area: area })
  }

  async leaveArea(area: string): Promise<void> {
    await this.call('app_leave_area', { p_area: area })
  }

  async savePushSubscription(input: PushSubscriptionInput): Promise<void> {
    await this.call('app_push_subscribe', {
      p_endpoint: input.endpoint,
      p_p256dh: input.p256dh,
      p_auth: input.auth,
      p_area: input.area,
    })
  }

  async removePushSubscription(endpoint: string): Promise<void> {
    await this.call('app_push_unsubscribe', { p_endpoint: endpoint })
  }

  async updateSettings(settings: Settings): Promise<Settings> {
    const current = await this.getSettings()
    assertLocation(settings.defaultLocation, current.defaultLocation)
    const { privacy, notifications } = settings
    const saved = await this.call<Settings>('app_update_settings', {
      p_default_location: settings.defaultLocation ?? '',
      p_show_location: privacy.showLocationOnProfile,
      p_show_reposts: privacy.showRepostsOnProfile,
      p_allow_comments: privacy.allowComments,
      p_notify_likes: notifications.likes,
      p_notify_comments: notifications.comments,
      p_notify_reposts: notifications.reposts,
    })
    this.notify()
    return saved
  }

  async listNotifications(): Promise<Notification[]> {
    if (!(await this.getViewer())) return []
    return this.call<Notification[]>('app_notifications')
  }

  async markNotificationsRead(): Promise<void> {
    await this.requireViewer()
    await this.call('app_mark_notifications_read')
    this.notify()
  }

  /* -------------------------------------------------------------- media */

  resolveMediaUrl(src: string): Promise<string | null> {
    if (!src.startsWith(MEDIA_PREFIX)) {
      return Promise.resolve(src.startsWith('https://') ? src : null)
    }
    const [bucket, path] = split(src.slice(MEDIA_PREFIX.length))
    return Promise.resolve(this.client.storage.from(bucket).getPublicUrl(path).data.publicUrl)
  }

  async reset(): Promise<void> {
    throw new RelloError('unsupported', 'Only the preview can be reset.')
  }

  /* ------------------------------------------------------------ helpers */

  /** Runs one of the database functions in supabase/upgrade.sql. */
  private async call<T = void>(name: string, args?: Record<string, unknown>): Promise<T> {
    const response = await this.client.rpc(name, args).then(
      (result) => result,
      () => {
        throw unreachable()
      },
    )
    if (response.error) throw databaseError(response.error)
    return tidy(response.data as T)
  }

  private async loadViewer(): Promise<Viewer | null> {
    const { data, error } = await this.client.auth.getSession()
    if (error) throw authError(error)
    if (!data.session) return null

    const found = await this.call<{ user: User; email: string } | null>('app_viewer')
    if (!found) {
      // The account was removed somewhere else.
      await this.client.auth.signOut({ scope: 'local' }).catch(() => undefined)
      return null
    }
    return { ...found, isDemo: false, hasPassword: hasPassword(data.session.user) }
  }

  private async requireViewer(): Promise<Viewer> {
    const viewer = await this.getViewer()
    if (!viewer) throw signedOut()
    return viewer
  }

  private assertEmailSignIn() {
    if (!this.emailSignIn) {
      throw new RelloError('unsupported', 'Use “Continue with Google” to sign in.')
    }
  }

  private async assertUsernameFree(username: string) {
    if (!(await this.call<boolean>('app_username_available', { p_username: username }))) {
      throw new RelloError('taken', 'That username is taken. Try another.', 'username')
    }
  }

  private async checkPassword(email: string, password: string, field: string) {
    const { error } = await this.client.auth.signInWithPassword({ email, password })
    if (!error) return
    if (error.code === 'invalid_credentials') {
      throw new RelloError('bad-credentials', 'That password is incorrect.', field)
    }
    throw authError(error)
  }

  private async toggle(name: string, postId: string, on: boolean): Promise<void> {
    await this.requireViewer()
    if (!UUID.test(postId)) throw missing('post')
    await this.call(name, { p_post: postId, p_on: on })
    this.notify()
  }

  /**
   * Uploads files as `work` asks for them, and removes them again if it is
   * refused. If the reply was lost the work may have been saved, so they stay.
   */
  private async withUploads<T>(
    work: (
      upload: (change: MediaChange, options?: { imagesOnly?: boolean }) => Promise<Upload | null>,
    ) => Promise<T>,
  ): Promise<T> {
    const added: string[] = []
    try {
      return await work(async (change, options) => {
        if (change.type !== 'new') return null
        const upload = await this.upload(change, options)
        added.push(`${BUCKET}/${upload.path}`)
        return upload
      })
    } catch (error) {
      if (!mayHaveSaved(error)) await this.removeFiles(added)
      throw error
    }
  }

  private async upload(
    { file, alt }: NewMedia,
    options?: { imagesOnly?: boolean },
  ): Promise<Upload> {
    invalidIf(mediaError(file, options), 'media')
    const clean = await this.prepare(file)
    invalidIf(mediaError(clean, options), 'media')
    const { userId } = this
    if (!userId) throw signedOut()

    const path = `${userId}/${crypto.randomUUID()}.${EXTENSIONS[clean.type]}`
    const { error } = await this.client.storage
      .from(BUCKET)
      .upload(path, clean, { contentType: clean.type, upsert: false })
    if (error) {
      // A slow connection can lose the reply after the file was saved. If it is
      // there, carry on instead of showing a false failure.
      const saved = await this.client.storage
        .from(BUCKET)
        .exists(path)
        .then(({ data }) => data === true)
        .catch(() => false)
      if (!saved) throw uploadError(error)
    }
    return {
      path,
      kind: mediaKindOf(clean.type)!,
      alt: Array.from(alt.trim()).slice(0, LIMITS.altText.max).join(''),
    }
  }

  /** Takes "bucket/path" names. A leftover file wastes space but breaks nothing. */
  private async removeFiles(files: string[]) {
    const buckets = new Map<string, string[]>()
    for (const file of files) {
      const [bucket, path] = split(file)
      buckets.set(bucket, [...(buckets.get(bucket) ?? []), path])
    }
    for (const [bucket, paths] of buckets) {
      await this.client.storage
        .from(bucket)
        .remove(paths)
        .catch(() => undefined)
    }
  }
}

/** A failure with no form field to blame: the server's answer is unknown. */
const mayHaveSaved = (error: unknown) =>
  error instanceof RelloError && error.code === 'storage' && error.field === undefined

function split(file: string): [bucket: string, path: string] {
  const slash = file.indexOf('/')
  return [file.slice(0, slash), file.slice(slash + 1)]
}

const hasPassword = (user: AuthUser) =>
  user.identities?.some((identity) => identity.provider === 'email') ??
  (user.app_metadata.providers as string[] | undefined)?.includes('email') ??
  false
