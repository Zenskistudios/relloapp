'use client'

import { useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { ErrorState, Loading, Notice } from '@/components/ui/States'
import { useQuery } from '@/data/hooks'
import type { Viewer } from '@/data/types'
import { RequireAccount } from '@/features/auth/RequireAccount'
import { postHref } from '@/lib/navigation'
import { PostForm } from './PostForm'
import { PostNotFound } from './PostScreen'

/** Waits for the person's default location before the form starts. */
function NewPost({ viewer }: { viewer: Viewer }) {
  const settings = useQuery(`settings:${viewer.user.id}`, (r) => r.getSettings())
  if (settings.loading) return <Loading rows={1} />
  if (settings.error) return <ErrorState error={settings.error} retry={settings.reload} />
  return <PostForm author={viewer.user} defaultLocation={settings.data?.defaultLocation} />
}

export function CreateScreen() {
  return (
    <RequireAccount reason="create a post">
      {(viewer) => <NewPost key={viewer.user.id} viewer={viewer} />}
    </RequireAccount>
  )
}

function EditExisting({ id, viewer }: { id: string; viewer: Viewer }) {
  const post = useQuery(`post:${id}`, (r) => r.getPost(id))
  // Hold the version being edited, so a change elsewhere cannot reset the form.
  const [editing, setEditing] = useState(post.data)
  if (!editing && post.data) setEditing(post.data)

  if (post.error) return <ErrorState error={post.error} retry={post.reload} />
  if (!editing) return post.loading ? <Loading rows={1} /> : <PostNotFound />
  if (editing.authorId !== viewer.user.id) {
    return (
      <>
        <PageHeader title="Edit post" back={postHref(id)} />
        <Notice tone="error">You can only edit your own posts.</Notice>
      </>
    )
  }
  return <PostForm author={viewer.user} post={editing} />
}

export function EditScreen({ id }: { id: string }) {
  return (
    <RequireAccount reason="edit your posts">
      {(viewer) => <EditExisting key={`${viewer.user.id}:${id}`} id={id} viewer={viewer} />}
    </RequireAccount>
  )
}
