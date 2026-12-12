import type {
  Comment,
  CommentView,
  FeedItem,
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
} from './types'

/**
 * The only way the screens read or change data.
 *
 * There are two implementations: ./local keeps everything in this browser, and
 * ./supabase uses the shared server. `createRepository` in ./index.ts picks one.
 *
 * Every method that changes something must check permissions itself and call the
 * listeners registered with `subscribe` once the change is saved. Failures are
 * thrown as `RelloError` with a message that can be shown as it is.
 */
export interface PushSubscriptionInput {
  endpoint: string
  p256dh: string
  auth: string
  /** The state alerts are wanted for, such as "Lagos". */
  area: string
}

export interface AreaInfo {
  members: number
  joined: boolean
}

export interface AreaCount {
  area: string
  members: number
}

export interface RelloRepository {
  /** Facts about where this implementation keeps data, for honest on-screen notes. */
  readonly info: {
    /** True when other people can see what is saved. */
    shared: boolean
    /** False when data will be lost on closing the page. */
    persistent: boolean
  }

  subscribe(listener: () => void): () => void

  /* account */
  getViewer(): Promise<Viewer | null>
  /** Null when the person must open a link sent to their email first. */
  signUp(input: SignUpInput): Promise<Viewer | null>
  signIn(input: SignInInput): Promise<Viewer>
  signInAsDemo(): Promise<Viewer>
  /** Leaves the app for Google, which sends the person back to /auth/callback. */
  signInWithGoogle(): Promise<void>
  /** Completes a sign-in that returned to the app, and says who is signed in. */
  finishSignIn(): Promise<Viewer | null>
  requestPasswordReset(email: string): Promise<void>
  /** For someone who arrived from a password reset email. */
  setNewPassword(password: string): Promise<void>
  signOut(): Promise<void>
  changePassword(currentPassword: string, newPassword: string): Promise<void>
  /** `confirmation` is the password, or the username when there is no password. */
  deleteAccount(confirmation: string): Promise<void>

  /* people */
  getProfile(username: string): Promise<Profile | null>
  searchPeople(query: string): Promise<User[]>
  updateProfile(input: ProfileInput): Promise<User>
  listProfileFeed(userId: string): Promise<FeedItem[]>

  /* posts — always newest first */
  listPosts(filter?: PostFilter): Promise<PostView[]>
  getPost(postId: string): Promise<PostView | null>
  createPost(input: PostInput): Promise<PostView>
  updatePost(postId: string, input: PostInput): Promise<PostView>
  deletePost(postId: string): Promise<void>
  setLiked(postId: string, liked: boolean): Promise<void>
  setBookmarked(postId: string, bookmarked: boolean): Promise<void>
  setReposted(postId: string, reposted: boolean): Promise<void>

  /* comments — oldest first */
  listComments(postId: string): Promise<CommentView[]>
  addComment(postId: string, body: string): Promise<Comment>
  deleteComment(commentId: string): Promise<void>

  /* stories — only ones that have not expired */
  listStoryGroups(): Promise<StoryGroup[]>
  addStory(input: StoryInput): Promise<Story>
  deleteStory(storyId: string): Promise<void>
  markStorySeen(storyId: string): Promise<void>

  /* reports */
  submitReport(input: ReportInput): Promise<void>
  listMyReports(): Promise<Report[]>

  /* settings and notifications */
  getSettings(): Promise<Settings>
  updateSettings(settings: Settings): Promise<Settings>
  /** Remembers a phone that asked for alerts about new posts in one state. */
  savePushSubscription(input: PushSubscriptionInput): Promise<void>
  removePushSubscription(endpoint: string): Promise<void>
  /* area communities: an area is a place such as "Ikeja, Lagos" */
  getArea(area: string): Promise<AreaInfo>
  listAreaCounts(): Promise<AreaCount[]>
  listMyAreas(): Promise<string[]>
  joinArea(area: string): Promise<void>
  leaveArea(area: string): Promise<void>
  listNotifications(): Promise<Notification[]>
  markNotificationsRead(): Promise<void>

  /** Turns a `MediaRef.src` into an address a browser can load. */
  resolveMediaUrl(src: string): Promise<string | null>

  /** Local preview only: puts the sample data back and removes everything saved here. */
  reset(): Promise<void>
}
