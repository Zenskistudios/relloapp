import { describe, expect, it } from 'vitest'
import { DATABASE_KEY } from '@/data/local/database'
import { LIMITS } from '@/lib/limits'
import { account, post, setup } from './helpers'

describe('accounts', () => {
  it('starts signed out', async () => {
    expect(await setup().repo.getViewer()).toBeNull()
  })

  it('signs up, signs out and signs back in', async () => {
    const { repo } = setup()
    const viewer = await repo.signUp({ ...account, username: '@NGOZI', email: ' Ngozi@Example.com ' })
    expect(viewer.user.username).toBe('ngozi')
    expect(viewer.email).toBe('ngozi@example.com')
    expect(viewer.isDemo).toBe(false)
    await repo.signOut()
    expect(await repo.getViewer()).toBeNull()
    await repo.signIn({ email: 'NGOZI@example.com', password: account.password })
    expect((await repo.getViewer())?.user.displayName).toBe('Ngozi Bello')
  })

  it('never saves the password in readable form', async () => {
    const { repo, text } = setup()
    await repo.signUp(account)
    expect(text.getItem(DATABASE_KEY)).not.toContain(account.password)
  })

  it('stays signed in after reopening', async () => {
    const { repo, make } = setup()
    await repo.signUp(account)
    expect((await make().getViewer())?.email).toBe(account.email)
  })

  it('refuses a taken username or email', async () => {
    const { repo } = setup()
    await expect(repo.signUp({ ...account, username: 'Adaeze' })).rejects.toMatchObject({
      code: 'taken',
      field: 'username',
    })
    await repo.signUp(account)
    await expect(repo.signUp({ ...account, username: 'someone' })).rejects.toMatchObject({
      code: 'taken',
      field: 'email',
    })
  })

  it.each([
    [{ displayName: 'A' }, 'displayName'],
    [{ username: 'ab' }, 'username'],
    [{ username: 'has space' }, 'username'],
    [{ username: 'admin' }, 'username'],
    [{ username: 'x'.repeat(LIMITS.username.max + 1) }, 'username'],
    [{ email: 'not-an-email' }, 'email'],
    [{ password: 'short1' }, 'password'],
    [{ password: 'onlyletters' }, 'password'],
  ])('rejects %j', async (change, field) => {
    const { repo } = setup()
    await expect(repo.signUp({ ...account, ...change })).rejects.toMatchObject({
      code: 'invalid',
      field,
    })
  })

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const { repo } = setup()
    await repo.signUp(account)
    await repo.signOut()
    const wrong = { code: 'bad-credentials', message: 'Email or password is incorrect.' }
    await expect(
      repo.signIn({ email: account.email, password: 'wrong-pass1' }),
    ).rejects.toMatchObject(wrong)
    await expect(
      repo.signIn({ email: 'nobody@example.com', password: 'wrong-pass1' }),
    ).rejects.toMatchObject(wrong)
    await expect(
      repo.signIn({ email: 'demo@rello.invalid', password: 'wrong-pass1' }),
    ).rejects.toMatchObject(wrong)
    expect(await repo.getViewer()).toBeNull()
  })

  it('changes the password', async () => {
    const { repo } = setup()
    await repo.signUp(account)
    await expect(repo.changePassword('nope12345', 'abuja2027')).rejects.toMatchObject({
      field: 'currentPassword',
    })
    await expect(repo.changePassword(account.password, 'weak')).rejects.toMatchObject({
      field: 'newPassword',
    })
    await repo.changePassword(account.password, 'abuja2027')
    await repo.signOut()
    await expect(repo.signIn(account)).rejects.toMatchObject({ code: 'bad-credentials' })
    await repo.signIn({ email: account.email, password: 'abuja2027' })
  })

  it('protects the demo account', async () => {
    const { repo } = setup()
    expect((await repo.signInAsDemo()).isDemo).toBe(true)
    await expect(repo.changePassword('a', 'abuja2027')).rejects.toMatchObject({ code: 'forbidden' })
    await expect(repo.deleteAccount('a')).rejects.toMatchObject({ code: 'forbidden' })
  })

  it('deletes an account and everything it made', async () => {
    const { repo } = setup()
    await repo.signUp(account)
    const mine = await repo.createPost(post())
    await repo.setLiked('sample-post-1', true)
    await repo.addComment('sample-post-1', 'Noted')
    const likesBefore = (await repo.getPost('sample-post-1'))!.counts

    await expect(repo.deleteAccount('wrong1234')).rejects.toMatchObject({ code: 'bad-credentials' })
    await repo.deleteAccount(account.password)

    expect(await repo.getViewer()).toBeNull()
    expect(await repo.getPost(mine.id)).toBeNull()
    expect(await repo.getProfile('ngozi')).toBeNull()
    const after = (await repo.getPost('sample-post-1'))!.counts
    expect(after.likes).toBe(likesBefore.likes - 1)
    expect(after.comments).toBe(likesBefore.comments - 1)
  })
})
