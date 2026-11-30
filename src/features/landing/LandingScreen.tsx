'use client'

import { ArrowRight, Search, Share2, UsersRound } from 'lucide-react'
import Link from 'next/link'
import { MenuButton } from '@/components/layout/MenuButton'
import { ButtonLink } from '@/components/ui/Button'
import { Media } from '@/components/ui/Media'
import { Wordmark } from '@/components/ui/Wordmark'
import { useViewer } from '@/data/hooks'
import type { MediaRef } from '@/data/types'
import { IS_SHARED } from '@/lib/backend'
import { CATEGORIES } from '@/lib/categories'
import { cn } from '@/lib/cn'
import { Skyline } from './Skyline'

const HERO: MediaRef = {
  kind: 'image',
  src: 'https://images.unsplash.com/photo-1548013759-dbf491716275?auto=format&fit=crop&w=1600&q=75',
  alt: 'Cars and a yellow tricycle in traffic on a Lagos road',
  credit: {
    name: 'Ayoola Salako',
    url: 'https://unsplash.com/photos/vehicles-on-road-during-daytime-fjefNIs0230',
  },
}

const STEPS = [
  { title: 'Discover information', text: 'Read the newest posts from your area, filtered by topic and place.', icon: Search, fill: 'bg-butter' },
  { title: 'Share your experiences', text: 'Post what you saw, with a photo or video and the place.', icon: Share2, fill: 'bg-lavender-soft' },
  { title: 'Stay connected to your community', text: 'Comment, repost, save posts and follow the day through stories.', icon: UsersRound, fill: 'bg-lavender' },
]

export function LandingScreen() {
  const signedIn = Boolean(useViewer().data)
  const primary = signedIn
    ? { href: '/home', label: 'Open RELLO' }
    : { href: '/signup', label: 'Join RELLO' }

  return (
    <div className="overflow-x-clip">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3 lg:py-5">
        <Wordmark href="/" className="text-3xl" />
        <nav aria-label="Main" className="hidden items-center gap-2 lg:flex">
          <a href="#how" className="px-3 py-2 font-medium">
            How it works
          </a>
          <a href="#topics" className="px-3 py-2 font-medium">
            Categories
          </a>
          {!signedIn && (
            <ButtonLink href="/signin" variant="ghost">
              Sign in
            </ButtonLink>
          )}
          <ButtonLink href={primary.href}>{primary.label}</ButtonLink>
        </nav>
        <div className="-mr-2.5 lg:hidden">
          <MenuButton />
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-5 lg:grid lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-12 lg:py-10">
          <div className="pt-3">
            <h1 className="text-[clamp(2rem,11vw,4.5rem)] leading-[1.04] font-bold tracking-tight lg:text-[clamp(2.75rem,4.2vw,3.5rem)]">
              Your community.
              <br />
              Your voice.
              <br />
              Your information.
            </h1>
            <p className="mt-4 max-w-md text-lg">
              Discover what&rsquo;s happening around you. Share what matters. Stay informed.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <ButtonLink href={primary.href} size="lg">
                {primary.label}
              </ButtonLink>
              <ButtonLink href="/explore" variant="outline" size="lg">
                Explore communities
              </ButtonLink>
            </div>
          </div>
          <div className="relative mt-10 lg:mt-0">
            <span aria-hidden="true" className="absolute -top-8 -right-12 size-44 rounded-full bg-lavender lg:size-72" />
            <span aria-hidden="true" className="absolute -right-8 -bottom-8 size-32 rounded-full bg-butter lg:size-52" />
            <Media media={HERO} className="relative aspect-[4/3] w-full rounded-card lg:aspect-square" />
          </div>
        </section>

        <section id="how" aria-labelledby="how-title" className="mx-auto max-w-6xl scroll-mt-4 px-5 py-14">
          <h2 id="how-title" className="text-2xl font-bold lg:text-3xl">
            How RELLO works
          </h2>
          <ol className="mt-6 grid grid-cols-3 gap-3 lg:gap-6">
            {STEPS.map(({ title, text, icon: Icon, fill }) => (
              <li key={title} className="flex flex-col items-center text-center lg:card lg:items-start lg:p-6 lg:text-left">
                <span className={cn('flex size-14 items-center justify-center rounded-full', fill)}>
                  <Icon className="size-6" aria-hidden="true" />
                </span>
                <h3 className="mt-3 text-sm leading-snug font-bold lg:text-xl">{title}</h3>
                <p className="mt-2 hidden text-muted lg:block">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="topics" aria-labelledby="topics-title" className="mx-auto max-w-6xl scroll-mt-4 px-5 pb-14">
          <h2 id="topics-title" className="text-2xl font-bold lg:text-3xl">
            What people share
          </h2>
          <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {CATEGORIES.map(({ id, label, icon: Icon, fill }) => (
              <li key={id}>
                <Link
                  href={`/explore?category=${id}`}
                  className={cn(
                    'flex h-full min-h-32 flex-col justify-between gap-3 rounded-card border-2 border-transparent p-4 transition hover:border-ink hover:shadow-pop',
                    fill,
                  )}
                >
                  <Icon className="size-8" aria-hidden="true" />
                  <span className="font-display text-lg leading-tight font-bold">{label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="promo-title" className="px-5 pb-10">
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-card border-2 border-ink bg-[#fbf8f1] px-6 pt-10 pb-36 lg:px-12 lg:pb-14">
            <span aria-hidden="true" className="absolute -top-20 -right-16 size-48 rounded-full bg-butter" />
            <span aria-hidden="true" className="absolute -right-24 -bottom-24 size-72 rounded-full bg-lavender lg:size-[26rem]" />
            <Skyline className="absolute right-0 bottom-0 h-28 w-full text-ink lg:h-44 lg:w-1/2" />
            <div className="relative max-w-lg">
              <h2 id="promo-title" className="text-4xl leading-tight font-bold lg:text-5xl">
                A stronger, more informed community.
              </h2>
              <p className="mt-4 text-lg">Together, we build a more connected Nigeria.</p>
              <ButtonLink href={primary.href} size="lg" className="mt-6">
                {primary.label}
                <ArrowRight className="size-5" aria-hidden="true" />
              </ButtonLink>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-sm">
          <p className="text-muted">
            {!IS_SHARED && 'Preview version. '}Posts are not verified. In an emergency, call{' '}
            <a href="tel:112" className="font-semibold underline">
              112
            </a>
            .
          </p>
          <nav aria-label="About RELLO" className="flex gap-5">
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
        </div>
      </footer>
    </div>
  )
}
