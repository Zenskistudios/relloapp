'use client'

import { Ellipsis, Flag, Pencil, SquareArrowOutUpRight, Trash2, UserRound } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import { IconButton } from '@/components/ui/Button'
import { ConfirmDialog, Dialog } from '@/components/ui/Dialog'
import { useToast } from '@/components/ui/Toast'
import { useRepository, useViewer } from '@/data/hooks'
import type { PostView } from '@/data/types'
import { editPostHref, postHref, profileHref, signInHref } from '@/lib/navigation'
import { ReportDialog } from './ReportDialog'

const itemClass =
  'flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left font-medium hover:bg-ink/5'

export function PostMenu({ post }: { post: PostView }) {
  const [open, setOpen] = useState<'menu' | 'delete' | 'report' | null>(null)
  const repository = useRepository()
  const viewer = useViewer().data
  // The post screen shows one post only.
  const onPostScreen = usePathname() === '/post'
  const router = useRouter()
  const toast = useToast()
  const close = () => setOpen(null)

  return (
    <>
      <IconButton
        label="Post options"
        aria-haspopup="dialog"
        onClick={() => setOpen('menu')}
        className="-mr-2"
      >
        <Ellipsis className="size-5" />
      </IconButton>

      <Dialog open={open === 'menu'} onClose={close} title="Post options">
        <ul>
          {!onPostScreen && (
            <li>
              <Link href={postHref(post.id)} className={itemClass}>
                <SquareArrowOutUpRight className="size-5" aria-hidden="true" />
                Open post
              </Link>
            </li>
          )}
          <li>
            <Link href={profileHref(post.author.username)} className={itemClass} onClick={close}>
              <UserRound className="size-5" aria-hidden="true" />
              View @{post.author.username}
            </Link>
          </li>
          {post.viewer.isAuthor ? (
            <>
              <li>
                <Link href={editPostHref(post.id)} className={itemClass}>
                  <Pencil className="size-5" aria-hidden="true" />
                  Edit post
                </Link>
              </li>
              <li>
                <button type="button" className={`${itemClass} text-danger-ink`} onClick={() => setOpen('delete')}>
                  <Trash2 className="size-5" aria-hidden="true" />
                  Delete post
                </button>
              </li>
            </>
          ) : (
            <li>
              <button
                type="button"
                className={itemClass}
                onClick={() => {
                  if (viewer) setOpen('report')
                  else router.push(signInHref(postHref(post.id)))
                }}
              >
                <Flag className="size-5" aria-hidden="true" />
                Report post
              </button>
            </li>
          )}
        </ul>
      </Dialog>

      <ConfirmDialog
        open={open === 'delete'}
        onClose={close}
        title="Delete this post?"
        confirmLabel="Delete post"
        onConfirm={async () => {
          await repository!.deletePost(post.id)
          toast('Post deleted.')
          // The post's own page has nothing left to show.
          if (onPostScreen) router.replace('/home')
        }}
      >
        The post and its comments will be removed. This cannot be undone.
      </ConfirmDialog>

      <ReportDialog
        target={open === 'report' ? { type: 'post', id: post.id } : null}
        onClose={close}
      />
    </>
  )
}
