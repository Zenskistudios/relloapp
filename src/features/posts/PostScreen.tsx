'use client'

import { FileQuestion } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState, ErrorState, Loading } from '@/components/ui/States'
import { useQuery } from '@/data/hooks'
import { CommentSection } from './CommentSection'
import { PostCard } from './PostCard'
import { IS_SHARED } from '@/lib/backend'

export function PostNotFound() {
  return (
    <EmptyState
      icon={FileQuestion}
      title="Post not found"
      action={<ButtonLink href="/home">Go to the feed</ButtonLink>}
    >
      {IS_SHARED
        ? 'It may have been deleted or removed, or the link is wrong.'
        : 'It may have been deleted. Posts written in this preview can only be opened in the browser where they were written.'}
    </EmptyState>
  )
}

export function PostScreen({ id }: { id: string }) {
  const post = useQuery(`post:${id}`, (repository) => repository.getPost(id))

  return (
    <>
      <PageHeader title="Post" back="/home" />
      {post.loading ? (
        <Loading label="Loading post" rows={1} />
      ) : post.error ? (
        <ErrorState error={post.error} retry={post.reload} />
      ) : !post.data ? (
        <PostNotFound />
      ) : (
        <>
          <PostCard post={post.data} full />
          <CommentSection post={post.data} />
        </>
      )}
    </>
  )
}
