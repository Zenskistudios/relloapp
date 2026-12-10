'use client'

import type { ReactNode } from 'react'
import { ErrorState, Loading } from '@/components/ui/States'
import type { Query } from '@/data/hooks'
import type { PostView } from '@/data/types'
import { PostCard } from './PostCard'

export function PostList({ posts, empty }: { posts: Query<PostView[]>; empty: ReactNode }) {
  if (posts.loading) return <Loading label="Loading posts" />
  if (posts.error) return <ErrorState error={posts.error} retry={posts.reload} />
  if (!posts.data?.length) return empty
  return (
    <ul className="space-y-4">
      {posts.data.map((post, index) => (
        <li
          key={post.id}
          className="animate-rise"
          style={{ animationDelay: `${Math.min(index, 6) * 45}ms` }}
        >
          <PostCard post={post} />
        </li>
      ))}
    </ul>
  )
}
