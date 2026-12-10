'use client'

import {
  Bell,
  Bookmark,
  CircleDashed,
  FileText,
  House,
  LogIn,
  LogOut,
  Mail,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  User,
  UserPlus,
  type LucideIcon,
} from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { IconButton } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { useViewer } from '@/data/hooks'
import { useSignOut } from '@/features/auth/useSignOut'

const itemClass =
  'flex min-h-12 w-full items-center gap-3 rounded-xl px-3 font-medium hover:bg-ink/5'

export function MenuButton() {
  const [open, setOpen] = useState(false)
  const viewer = useViewer().data
  const signOut = useSignOut()
  const close = () => setOpen(false)

  const links: Array<[string, string, LucideIcon]> = [
    ['/home', 'Home', House],
    ['/explore', 'Explore', Search],
    ['/stories', 'Stories', CircleDashed],
    ...(viewer
      ? ([
          ['/profile', 'Your profile', User],
          ['/bookmarks', 'Bookmarks', Bookmark],
          ['/notifications', 'Notifications', Bell],
          ['/settings', 'Settings', Settings],
        ] as Array<[string, string, LucideIcon]>)
      : ([
          ['/signin', 'Sign in', LogIn],
          ['/signup', 'Join RELLO', UserPlus],
        ] as Array<[string, string, LucideIcon]>)),
    ['/privacy', 'Privacy', ShieldCheck],
    ['/terms', 'Terms', FileText],
    ['/contact', 'Contact', Mail],
  ]

  return (
    <>
      <IconButton label="Open menu" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <Menu className="size-6" />
      </IconButton>
      <Dialog open={open} onClose={close} title="Menu" side>
        <nav aria-label="Menu">
          <ul>
            {links.map(([href, label, Icon]) => (
              <li key={href}>
                <Link href={href} className={itemClass} onClick={close}>
                  <Icon className="size-5" aria-hidden="true" />
                  {label}
                </Link>
              </li>
            ))}
            {viewer && (
              <li>
                <button
                  type="button"
                  className={`${itemClass} text-danger-ink`}
                  onClick={() => {
                    close()
                    void signOut()
                  }}
                >
                  <LogOut className="size-5" aria-hidden="true" />
                  Sign out
                </button>
              </li>
            )}
          </ul>
        </nav>
      </Dialog>
    </>
  )
}
