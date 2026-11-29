import { describe, expect, it } from 'vitest'
import { LIMITS } from '@/lib/limits'
import { account, image, post, setup } from './helpers'

async function signedIn() {
  const kit = setup()
  await kit.repo.signUp(account)
  return kit
}

describe('feed', () => {
  it('lists posts newest first', async () => {
    const { repo } = setup()
    const dates = (await repo.listPosts()).map((p) => p.createdAt)
    expect(dates.length).toBeGreaterThan(5)
    expect(dates).toEqual([...dates].sort().reverse())
  })

  it('puts a new post at the top however much others are liked', async () => {
    const { repo, clock } = await signedIn()
    clock.advance(1000)
    const created = await repo.createPost(post())
    expect((await repo.listPosts())[0]?.id).toBe(created.id)
  })

  it('filters by category', async () => {
    const posts = await setup().repo.listPosts({ category: 'power' })
    expect(posts.length).toBeGreaterThan(0)
    expect(posts.every((p) => p.category === 'power')).toBe(true)
  })

  it('filters by one place or a whole state', async () => {
    const { repo } = setup()
    const ikeja = await repo.listPosts({ location: 'Ikeja, Lagos' })
    expect(ikeja.map((p) => p.location)).toEqual(['Ikeja, Lagos'])
    const lagos = await repo.listPosts({ location: 'Lagos' })
    expect(lagos.length).toBeGreaterThan(ikeja.length)
    expect(lagos.every((p) => p.location?.endsWith(', Lagos'))).toBe(true)
  })

  it.each([
    ['allen avenue', 'sample-post-1'],
    ['  READING   club ', 'sample-post-4'],
    ['Ibadan rain', 'sample-post-3'],
    ['@lolamartins harmattan', 'sample-post-10'],
  ])('searches for %s', async (query, id) => {
    const found = await setup().repo.listPosts({ query })
    expect(found.map((p) => p.id)).toContain(id)
  })

  it('returns nothing for a search with no match, and combines filters', async () => {
    const { repo } = setup()
    expect(await repo.listPosts({ query: 'zzzz' })).toEqual([])
    expect(await repo.listPosts({ query: 'allen', category: 'power' })).toEqual([])
  })

  it('finds people', async () => {
    const people = await setup().repo.searchPeople('tunde')
    expect(people.map((p) => p.username)).toEqual(['tunde_a'])
  })
})

describe('writing posts', () => {
  it('needs an account', async () => {
    await expect(setup().repo.createPost(post())).rejects.toMatchObject({ code: 'not-signed-in' })
  })

  it.each([
    [{ body: '   ' }, 'body'],
    [{ body: 'a'.repeat(LIMITS.postBody.max + 1) }, 'body'],
    [{ headline: 'a'.repeat(LIMITS.headline.max + 1) }, 'headline'],
    [{ category: 'sport' as never }, 'category'],
    [{ location: 'Atlantis' }, 'location'],
  ])('rejects bad input (%#)', async (change, field) => {
    const { repo } = await signedIn()
    await expect(repo.createPost(post(change))).rejects.toMatchObject({ field })
  })

  it('allows exactly the limit, counting an emoji once', async () => {
    const { repo } = await signedIn()
    await repo.createPost(post({ body: '🌧'.repeat(LIMITS.postBody.max) }))
  })

  it('saves a photo, replaces it and removes it', async () => {
    const { repo, media } = await signedIn()
    const created = await repo.createPost(
      post({ media: { type: 'new', file: image(), alt: 'A road' } }),
    )
    const first = created.media!.src.replace('local:', '')
    expect(created.media).toMatchObject({ kind: 'image', alt: 'A road' })
    expect(await media.get(first)).toBeDefined()

    const kept = await repo.updatePost(created.id, post({ body: 'Edited' }))
    expect(kept.media?.src).toBe(created.media!.src)

    const replaced = await repo.updatePost(
      created.id,
      post({ media: { type: 'new', file: image(50, 'video/mp4'), alt: '' } }),
    )
    expect(replaced.media?.kind).toBe('video')
    expect(await media.get(first)).toBeUndefined()

    const second = replaced.media!.src.replace('local:', '')
    const removed = await repo.updatePost(created.id, post({ media: { type: 'remove' } }))
    expect(removed.media).toBeNull()
    expect(await media.get(second)).toBeUndefined()
  })

  it.each([
    ['a large file', image(LIMITS.mediaBytes + 1)],
    ['an empty file', image(0)],
    ['a document', image(10, 'application/pdf')],
    ['an SVG', image(10, 'image/svg+xml')],
  ])('refuses %s', async (_, file) => {
    const { repo } = await signedIn()
    const before = (await repo.listPosts()).length
    await expect(
      repo.createPost(post({ media: { type: 'new', file, alt: '' } })),
    ).rejects.toMatchObject({ field: 'media' })
    expect((await repo.listPosts()).length).toBe(before)
  })

  it('edits a post and records that it was edited', async () => {
    const { repo, clock } = await signedIn()
    const created = await repo.createPost(post())
    clock.advance(60_000)
    const edited = await repo.updatePost(
      created.id,
      post({ headline: 'New headline', category: 'traffic', location: null }),
    )
    expect(edited).toMatchObject({
      headline: 'New headline',
      category: 'traffic',
      location: null,
      createdAt: created.createdAt,
    })
    expect(edited.editedAt).not.toBeNull()
  })

  it('lets only the writer edit or delete', async () => {
    const { repo } = await signedIn()
    await expect(repo.updatePost('sample-post-1', post())).rejects.toMatchObject({
      code: 'forbidden',
    })
    await expect(repo.deletePost('sample-post-1')).rejects.toMatchObject({ code: 'forbidden' })
  })

  it('deletes a post with its comments, likes and file', async () => {
    const { repo, media } = await signedIn()
    const created = await repo.createPost(
      post({ media: { type: 'new', file: image(), alt: '' } }),
    )
    await repo.setLiked(created.id, true)
    await repo.setBookmarked(created.id, true)
    await repo.addComment(created.id, 'Mine')
    await repo.deletePost(created.id)
    expect(await repo.getPost(created.id)).toBeNull()
    expect(await repo.listComments(created.id)).toEqual([])
    expect(await repo.listPosts({ bookmarkedOnly: true })).toEqual([])
    expect(await media.get(created.media!.src.replace('local:', ''))).toBeUndefined()
  })
})

describe('likes, bookmarks, reposts', () => {
  it('toggles each one without double counting', async () => {
    const { repo } = await signedIn()
    const before = (await repo.getPost('sample-post-2'))!
    for (const set of [repo.setLiked, repo.setBookmarked, repo.setReposted]) {
      await set.call(repo, 'sample-post-2', true)
      await set.call(repo, 'sample-post-2', true)
    }
    const on = (await repo.getPost('sample-post-2'))!
    expect(on.counts.likes).toBe(before.counts.likes + 1)
    expect(on.counts.reposts).toBe(before.counts.reposts + 1)
    expect(on.viewer).toMatchObject({ liked: true, bookmarked: true, reposted: true })

    await repo.setLiked('sample-post-2', false)
    await repo.setBookmarked('sample-post-2', false)
    await repo.setReposted('sample-post-2', false)
    const off = (await repo.getPost('sample-post-2'))!
    expect(off.counts).toEqual(before.counts)
    expect(off.viewer).toMatchObject({ liked: false, bookmarked: false, reposted: false })
  })

  it('needs an account and an existing post', async () => {
    const { repo } = setup()
    await expect(repo.setLiked('sample-post-1', true)).rejects.toMatchObject({
      code: 'not-signed-in',
    })
    await repo.signUp(account)
    await expect(repo.setLiked('nope', true)).rejects.toMatchObject({ code: 'not-found' })
  })

  it('keeps bookmarks private to each person', async () => {
    const { repo } = await signedIn()
    await repo.setBookmarked('sample-post-2', true)
    expect((await repo.listPosts({ bookmarkedOnly: true })).map((p) => p.id)).toEqual([
      'sample-post-2',
    ])
    await repo.signInAsDemo()
    expect((await repo.listPosts({ bookmarkedOnly: true })).map((p) => p.id)).not.toContain(
      'sample-post-2',
    )
    await repo.signOut()
    expect(await repo.listPosts({ bookmarkedOnly: true })).toEqual([])
  })

  it('does not let you repost your own post', async () => {
    const { repo } = await signedIn()
    const mine = await repo.createPost(post())
    await expect(repo.setReposted(mine.id, true)).rejects.toMatchObject({ code: 'forbidden' })
  })

  it('shows reposts on the profile, newest action first', async () => {
    const { repo, clock } = await signedIn()
    const mine = await repo.createPost(post())
    clock.advance(1000)
    await repo.setReposted('sample-post-8', true)
    const me = (await repo.getViewer())!.user
    const feed = await repo.listProfileFeed(me.id)
    expect(feed.map((i) => [i.post.id, i.repostedAt !== null])).toEqual([
      ['sample-post-8', true],
      [mine.id, false],
    ])
  })
})

describe('comments', () => {
  it('adds comments oldest first and counts them', async () => {
    const { repo, clock } = await signedIn()
    const before = (await repo.getPost('sample-post-1'))!.counts.comments
    clock.advance(1000)
    await repo.addComment('sample-post-1', '  Thank you  ')
    const comments = await repo.listComments('sample-post-1')
    expect(comments.at(-1)).toMatchObject({ body: 'Thank you', canDelete: true })
    expect(comments.length).toBe(before + 1)
  })

  it('rejects empty and over-long comments', async () => {
    const { repo } = await signedIn()
    await expect(repo.addComment('sample-post-1', '  ')).rejects.toMatchObject({ field: 'body' })
    await expect(
      repo.addComment('sample-post-1', 'a'.repeat(LIMITS.comment.max + 1)),
    ).rejects.toMatchObject({ field: 'body' })
  })

  it('lets the writer of the comment or of the post delete it', async () => {
    const { repo } = await signedIn()
    const mine = await repo.createPost(post())
    await repo.signInAsDemo()
    const theirs = await repo.addComment(mine.id, 'On your post')
    await expect(repo.deleteComment('sample-comment-1')).rejects.toMatchObject({
      code: 'forbidden',
    })
    await repo.signIn(account)
    await repo.deleteComment(theirs.id)
    expect(await repo.listComments(mine.id)).toEqual([])
  })
})
