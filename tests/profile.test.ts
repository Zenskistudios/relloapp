import { describe, expect, it } from 'vitest'
import { DATABASE_KEY } from '@/data/local/database'
import type { ProfileInput, Settings } from '@/data/types'
import { STORY_LIFETIME_MS } from '@/lib/limits'
import { account, image, post, setup } from './helpers'

async function signedIn() {
  const kit = setup()
  await kit.repo.signUp(account)
  return kit
}

const profile = (over: Partial<ProfileInput> = {}): ProfileInput => ({
  displayName: 'Ngozi B.',
  username: 'ngozi_b',
  bio: 'Hello',
  location: 'Ikeja, Lagos',
  avatar: { type: 'keep' },
  cover: { type: 'keep' },
  ...over,
})

const settings = (over: (s: Settings) => void = () => {}) => {
  const value: Settings = {
    defaultLocation: null,
    privacy: { showLocationOnProfile: true, showRepostsOnProfile: true, allowComments: true },
    notifications: { likes: true, comments: true, reposts: true },
  }
  over(value)
  return value
}

describe('profile', () => {
  it('saves changes and moves the profile address', async () => {
    const { repo } = await signedIn()
    await repo.updateProfile(profile())
    expect(await repo.getProfile('ngozi')).toBeNull()
    expect(await repo.getProfile('ngozi_b')).toMatchObject({
      displayName: 'Ngozi B.',
      bio: 'Hello',
      location: 'Ikeja, Lagos',
      isViewer: true,
      postCount: 0,
    })
  })

  it('refuses another person’s username without changing anything', async () => {
    const { repo } = await signedIn()
    await expect(
      repo.updateProfile(
        profile({ username: 'chioma', avatar: { type: 'new', file: image(), alt: '' } }),
      ),
    ).rejects.toMatchObject({ field: 'username' })
    expect((await repo.getViewer())?.user.avatar).toBeNull()
  })

  it('accepts a photo but not a video as profile picture', async () => {
    const { repo } = await signedIn()
    await expect(
      repo.updateProfile(
        profile({ avatar: { type: 'new', file: image(10, 'video/mp4'), alt: '' } }),
      ),
    ).rejects.toMatchObject({ field: 'media' })
    const user = await repo.updateProfile(
      profile({ avatar: { type: 'new', file: image(), alt: 'Me' } }),
    )
    expect(user.avatar?.src).toMatch(/^local:/)
  })

  it('hides your location from others when you ask', async () => {
    const { repo } = await signedIn()
    await repo.updateProfile(profile())
    await repo.createPost(post())
    await repo.updateSettings(settings((s) => (s.privacy.showLocationOnProfile = false)))
    expect((await repo.getProfile('ngozi_b'))?.location).toBe('Ikeja, Lagos')
    await repo.signInAsDemo()
    expect((await repo.getProfile('ngozi_b'))?.location).toBeNull()
    expect(await repo.searchPeople('ikeja ngozi')).toEqual([])
    // The place on a post is separate: the writer chose to add it.
    expect((await repo.listPosts({ query: 'Test headline' }))[0]?.location).toBe('Yaba, Lagos')
  })

  it('hides reposts and turns comments off when you ask', async () => {
    const { repo } = await signedIn()
    const mine = await repo.createPost(post())
    await repo.setReposted('sample-post-1', true)
    await repo.updateSettings(
      settings((s) => {
        s.privacy.showRepostsOnProfile = false
        s.privacy.allowComments = false
      }),
    )
    const me = (await repo.getViewer())!.user
    expect(await repo.listProfileFeed(me.id)).toHaveLength(2)
    await repo.addComment(mine.id, 'I can still comment on my own')

    await repo.signInAsDemo()
    expect(await repo.listProfileFeed(me.id)).toHaveLength(1)
    expect((await repo.getPost(mine.id))?.allowsComments).toBe(false)
    await expect(repo.addComment(mine.id, 'Hi')).rejects.toMatchObject({ code: 'forbidden' })
  })
})

describe('notifications', () => {
  it('tells you what others did, respects your choices and can be marked read', async () => {
    const { repo, clock } = await signedIn()
    const mine = await repo.createPost(post())
    await repo.setLiked(mine.id, true) // your own like is not news
    expect(await repo.listNotifications()).toEqual([])

    await repo.signInAsDemo()
    clock.advance(1000)
    await repo.setLiked(mine.id, true)
    clock.advance(1000)
    await repo.addComment(mine.id, 'Hello')
    clock.advance(1000)
    await repo.setReposted(mine.id, true)

    await repo.signIn(account)
    let list = await repo.listNotifications()
    expect(list.map((n) => n.type)).toEqual(['repost', 'comment', 'like'])
    expect(list.every((n) => n.unread)).toBe(true)

    clock.advance(1000)
    await repo.markNotificationsRead()
    expect((await repo.listNotifications()).some((n) => n.unread)).toBe(false)

    await repo.updateSettings(settings((s) => (s.notifications.likes = false)))
    list = await repo.listNotifications()
    expect(list.map((n) => n.type)).toEqual(['repost', 'comment'])
  })
})

describe('stories', () => {
  const story = { text: 'Rain here', category: 'weather', location: null, media: null } as const

  it('shows your story first and removes it after 24 hours', async () => {
    const { repo, clock } = await signedIn()
    const created = await repo.addStory({ ...story })
    expect((await repo.listStoryGroups())[0]?.stories[0]?.id).toBe(created.id)

    clock.advance(STORY_LIFETIME_MS - 1)
    expect((await repo.listStoryGroups()).flatMap((g) => g.stories).map((s) => s.id)).toContain(
      created.id,
    )
    clock.advance(1)
    expect((await repo.listStoryGroups()).flatMap((g) => g.stories).map((s) => s.id)).not.toContain(
      created.id,
    )
  })

  it('renews only the sample stories once all of them expire', async () => {
    const { repo, clock } = await signedIn()
    await repo.addStory({ ...story })
    clock.advance(3 * STORY_LIFETIME_MS)
    const groups = await repo.listStoryGroups()
    expect(groups.length).toBeGreaterThan(0)
    expect(groups.every((g) => g.author.isSample)).toBe(true)
  })

  it('remembers what you have watched and moves it to the end', async () => {
    const { repo } = await signedIn()
    const first = (await repo.listStoryGroups())[0]!
    for (const s of first.stories) await repo.markStorySeen(s.id)
    const after = await repo.listStoryGroups()
    expect(after.at(-1)?.author.id).toBe(first.author.id)
    expect(after.at(-1)?.allSeen).toBe(true)
  })

  it('needs words or a file, and lets only the writer delete', async () => {
    const { repo } = await signedIn()
    await expect(repo.addStory({ ...story, text: ' ' })).rejects.toMatchObject({ field: 'text' })
    await repo.addStory({ ...story, text: '', media: { file: image(), alt: '' } })
    await expect(
      repo.deleteStory((await repo.listStoryGroups()).at(-1)!.stories[0]!.id),
    ).rejects.toMatchObject({ code: 'forbidden' })
  })

  it('takes one report per person and none on your own', async () => {
    const { repo } = await signedIn()
    const mine = await repo.createPost(post())
    const report = {
      target: { type: 'post', id: 'sample-post-1' },
      reason: 'spam-or-scam',
      details: '',
    } as const
    await repo.submitReport({ ...report })
    await expect(repo.submitReport({ ...report })).rejects.toMatchObject({ code: 'taken' })
    await expect(
      repo.submitReport({ ...report, target: { type: 'post', id: mine.id } }),
    ).rejects.toMatchObject({ code: 'forbidden' })
    expect(await repo.listMyReports()).toHaveLength(1)
  })
})

describe('saved data', () => {
  it('starts again if the saved data is unreadable, keeping a copy', async () => {
    const { repo, text } = setup()
    text.setItem(DATABASE_KEY, '{broken')
    expect((await repo.listPosts()).length).toBeGreaterThan(0)
    expect(text.getItem('rello.v1.unreadable')).toBe('{broken')
  })

  it('explains when there is no room, and saves nothing', async () => {
    const { repo, text } = await signedIn()
    const before = text.getItem(DATABASE_KEY)
    const original = text.setItem
    text.setItem = () => {
      throw new Error('QuotaExceededError')
    }
    await expect(repo.createPost(post())).rejects.toMatchObject({ code: 'storage' })
    text.setItem = original
    expect(text.getItem(DATABASE_KEY)).toBe(before)
  })

  it('tells listeners about changes', async () => {
    const { repo } = setup()
    let calls = 0
    const stop = repo.subscribe(() => calls++)
    await repo.signInAsDemo()
    stop()
    await repo.signOut()
    expect(calls).toBe(1)
  })

  it('resets to the sample data', async () => {
    const { repo } = await signedIn()
    const mine = await repo.createPost(post())
    await repo.reset()
    expect(await repo.getViewer()).toBeNull()
    expect(await repo.getPost(mine.id)).toBeNull()
  })
})
