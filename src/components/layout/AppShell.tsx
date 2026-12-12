'use client'

import { CirclePlus } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { Suspense, type ReactNode } from 'react'
import { ButtonLink } from '@/components/ui/Button'
import { Avatar } from '@/components/ui/Media'
import { Notice } from '@/components/ui/States'
import { Wordmark } from '@/components/ui/Wordmark'
import { useRepository, useViewer } from '@/data/hooks'
import { useT } from '@/lib/i18n'
import { RadioBar } from '@/features/radio/RadioBar'
import { useUnreadCount } from '@/features/notifications/NotificationBell'
import { CATEGORIES } from '@/lib/categories'
import { cn } from '@/lib/cn'
import { profileHref } from '@/lib/navigation'
import { BOTTOM_NAV, SIDEBAR_NAV } from './navigation'

type Children = (shownProfile: string | null) => ReactNode

function ReadShownProfile({ children }: { children: Children }) {
  return children(useSearchParams().get('name'))
}

/** Which profile the address names. The menu is drawn straight away, then updated. */
function WithShownProfile({ children }: { children: Children }) {
  return (
    <Suspense fallback={children(null)}>
      <ReadShownProfile>{children}</ReadShownProfile>
    </Suspense>
  )
}

function Sidebar({ shownProfile }: { shownProfile: string | null }) {
  const t = useT()
  const pathname = usePathname()
  const viewer = useViewer()
  const unread = useUnreadCount()
  const user = viewer.data?.user

  return (
    <div className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col overflow-y-auto border-r border-line px-4 py-5 lg:flex">
      <Wordmark href="/home" className="mx-3 h-9" />
      <nav aria-label="Main" className="mt-5">
        <ul className="space-y-1">
          {SIDEBAR_NAV.map(({ href, label, icon: Icon, match }) => {
            const active = match(pathname, user?.username ?? null, shownProfile)
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex min-h-11 items-center gap-3 rounded-xl px-3 font-medium',
                    active ? 'bg-lavender-soft font-bold text-link' : 'hover:bg-ink/5',
                  )}
                >
                  <Icon className="size-5" strokeWidth={active ? 2.5 : 2} aria-hidden="true" />
                  {t(label)}
                  {href === '/notifications' && unread > 0 && (
                    <span className="ml-auto rounded-full bg-ink px-2 py-0.5 text-xs text-on-ink">
                      {unread}
                      <span className="sr-only"> new</span>
                    </span>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
      <ButtonLink href="/create" variant="lavender" size="lg" className="mt-4">
        <CirclePlus className="size-5" aria-hidden="true" />
        Create post
      </ButtonLink>

      <div className="mt-auto pt-6">
        {viewer.loading ? null : user ? (
          <Link
            href={profileHref(user.username)}
            className="flex items-center gap-3 rounded-xl p-2 hover:bg-ink/5"
          >
            <Avatar user={user} />
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold">{user.displayName}</span>
              <span className="block truncate text-sm text-muted">@{user.username}</span>
            </span>
          </Link>
        ) : (
          <div className="space-y-2">
            <ButtonLink href="/signup" block>
              Join RELLO
            </ButtonLink>
            <ButtonLink href="/signin" variant="outline" block>
              Sign in
            </ButtonLink>
          </div>
        )}
      </div>
    </div>
  )
}

function Aside() {
  // Explore already lists the categories in its own column.
  const onExplore = usePathname() === '/explore'
  return (
    <aside className="sticky top-0 hidden h-dvh w-72 shrink-0 overflow-y-auto py-5 pr-4 xl:block">
      {!onExplore && (
        <section className="card mb-4 p-4" aria-labelledby="aside-categories">
          <h2 id="aside-categories" className="font-bold">
            Browse by category
          </h2>
          <ul className="mt-3 grid grid-cols-2 gap-2">
            {CATEGORIES.map(({ id, short, icon: Icon, fill }) => (
              <li key={id}>
                <Link
                  href={`/explore?category=${id}`}
                  className={cn('flex min-h-16 flex-col justify-center gap-1 rounded-xl px-3 text-sm font-bold', fill)}
                >
                  <Icon className="size-5" aria-hidden="true" />
                  {short}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="rounded-card bg-ink p-4 text-on-ink">
        <h2 className="font-bold">In an emergency, call 112</h2>
        <p className="mt-1 text-sm text-on-ink/80">
          In Lagos you can also call 767. RELLO is not an emergency service and posts are not
          verified.
        </p>
      </section>
      <nav aria-label="About RELLO" className="mt-4 flex flex-wrap gap-x-4 px-1 text-sm text-muted">
        <Link href="/privacy" className="py-2 underline">
          Privacy
        </Link>
        <Link href="/terms" className="py-2 underline">
          Terms
        </Link>
        <Link href="/contact" className="py-2 underline">
          Contact
        </Link>
      </nav>
    </aside>
  )
}

function BottomNav({ shownProfile }: { shownProfile: string | null }) {
  const t = useT()
  const pathname = usePathname()
  const username = useViewer().data?.user.username ?? null
  return (
    <nav
      aria-label="Main"
      className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-cream/95 backdrop-blur lg:hidden"
    >
      <ul className="mx-auto flex max-w-xl">
        {BOTTOM_NAV.map(({ href, label, icon: Icon, match }) => {
          const active = match(pathname, username, shownProfile)
          const isCreate = href === '/create'
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium',
                  active && 'font-bold text-link',
                )}
              >
                {isCreate ? (
                  <span className={cn('rounded-full', active ? 'bg-violet text-white' : 'bg-ink text-on-ink')}>
                    <Icon className="size-7" aria-hidden="true" />
                  </span>
                ) : (
                  <Icon className="size-6" strokeWidth={active ? 2.6 : 2} aria-hidden="true" />
                )}
                {t(label)}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

function StorageWarning() {
  const repository = useRepository()
  if (!repository || repository.info.persistent) return null
  return (
    <div className="pt-3">
      <Notice tone="error">
        This browser is blocking storage, so anything you add will be lost when you close the page.
      </Notice>
    </div>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-[78rem] justify-center">
      <a
        href="#content"
        className="sr-only z-50 rounded-lg bg-ink px-4 py-3 text-on-ink focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <WithShownProfile>{(name) => <Sidebar shownProfile={name} />}</WithShownProfile>
      <main id="content" className="w-full max-w-[40rem] min-w-0 px-4 pb-28 lg:px-8 lg:pb-12">
        <StorageWarning />
        {children}
      </main>
      <Aside />
      <RadioBar />
      <WithShownProfile>{(name) => <BottomNav shownProfile={name} />}</WithShownProfile>
    </div>
  )
}
