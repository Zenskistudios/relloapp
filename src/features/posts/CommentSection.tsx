'use client'

import { MessageCircle, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { Button, ButtonLink, IconButton } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/Dialog'
import { TextArea } from '@/components/ui/Field'
import { Avatar } from '@/components/ui/Media'
import { EmptyState, ErrorState, Loading, Notice } from '@/components/ui/States'
import { RelloError, messageFor } from '@/data/errors'
import { useQuery, useRepository, useViewer } from '@/data/hooks'
import type { PostView } from '@/data/types'
import { LIMITS } from '@/lib/limits'
import { postHref, profileHref, signInHref } from '@/lib/navigation'
import { formatDateTime, timeAgo } from '@/lib/time'
import { commentError } from '@/lib/validation'

function CommentForm({ postId }: { postId: string }) {
  const repository = useRepository()
  const [body, setBody] = useState('')
  const [error, setError] = useState<string | undefined>()
  const [problem, setProblem] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!repository) return
    const found = commentError(body)
    setError(found)
    setProblem(null)
    if (found) return
    setPending(true)
    try {
      await repository.addComment(postId, body)
      setBody('')
    } catch (failure) {
      if (failure instanceof RelloError && failure.field === 'body') setError(failure.message)
      else setProblem(messageFor(failure))
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-2">
      <TextArea
        label="Add a comment"
        placeholder="Add something helpful"
        rows={2}
        max={LIMITS.comment.max}
        value={body}
        error={error}
        onChange={(event) => {
          setBody(event.target.value)
          setError(undefined)
        }}
      />
      {problem && <Notice tone="error">{problem}</Notice>}
      <div className="flex justify-end">
        <Button type="submit" variant="lavender" pending={pending}>
          Post comment
        </Button>
      </div>
    </form>
  )
}

export function CommentSection({ post }: { post: PostView }) {
  const repository = useRepository()
  const viewer = useViewer()
  const comments = useQuery(`comments:${post.id}`, (r) => r.listComments(post.id))
  const [deleting, setDeleting] = useState<string | null>(null)

  return (
    <section id="comments" aria-labelledby="comments-title" className="mt-6 scroll-mt-4 space-y-4">
      <h2 id="comments-title" className="text-lg font-bold">
        Comments ({post.counts.comments})
      </h2>

      {viewer.loading ? null : !post.allowsComments ? (
        <Notice>The writer has turned comments off for this post.</Notice>
      ) : viewer.data ? (
        <CommentForm postId={post.id} />
      ) : (
        <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-sm">Sign in to join the conversation.</p>
          <ButtonLink href={signInHref(postHref(post.id))}>Sign in</ButtonLink>
        </div>
      )}

      {comments.loading ? (
        <Loading label="Loading comments" rows={1} />
      ) : comments.error ? (
        <ErrorState error={comments.error} retry={comments.reload} />
      ) : comments.data?.length === 0 ? (
        <EmptyState icon={MessageCircle} title="No comments yet">
          Comments will show here, oldest first.
        </EmptyState>
      ) : (
        <ol className="space-y-3">
          {comments.data?.map((comment) => (
            <li key={comment.id} className="card flex gap-3 p-3.5">
              <Link href={profileHref(comment.author.username)} tabIndex={-1} aria-hidden="true">
                <Avatar user={comment.author} size="sm" />
              </Link>
              <div className="min-w-0 flex-1">
                <p className="text-sm">
                  <Link href={profileHref(comment.author.username)} className="font-bold">
                    {comment.author.displayName}
                  </Link>{' '}
                  <span className="text-muted">
                    •{' '}
                    <time dateTime={comment.createdAt} title={formatDateTime(comment.createdAt)}>
                      {timeAgo(comment.createdAt)}
                    </time>
                    {comment.author.isSample && ' • Sample'}
                  </span>
                </p>
                <p className="mt-0.5 whitespace-pre-line">{comment.body}</p>
              </div>
              {comment.canDelete && (
                <IconButton
                  label={`Delete comment by ${comment.author.displayName}`}
                  onClick={() => setDeleting(comment.id)}
                  className="-mt-2 -mr-2"
                >
                  <Trash2 className="size-4.5" />
                </IconButton>
              )}
            </li>
          ))}
        </ol>
      )}

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="Delete this comment?"
        confirmLabel="Delete comment"
        onConfirm={() => repository!.deleteComment(deleting!)}
      >
        This cannot be undone.
      </ConfirmDialog>
    </section>
  )
}
