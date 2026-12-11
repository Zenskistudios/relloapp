'use client'

import { Search, Share2 } from 'lucide-react'
import Link from 'next/link'
import { MenuButton } from '@/components/layout/MenuButton'
import { ButtonLink } from '@/components/ui/Button'
import { Media } from '@/components/ui/Media'
import { Wordmark } from '@/components/ui/Wordmark'
import { useViewer } from '@/data/hooks'
import type { MediaRef } from '@/data/types'
import { IS_SHARED } from '@/lib/backend'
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
  { title: 'Discover information', text: 'Read the newest posts from your area, filtered by topic and place.', icon: Search, fill: 'bg-butter/70' },
  { title: 'Share your experiences', text: 'Post what you saw, with a photo or video and the place.', icon: Share2, fill: 'bg-lavender-soft' },
  { title: 'Stay connected to\u00a0your community', text: 'Comment, repost, save posts and follow the day through stories.', icon: PeopleIcon, fill: 'bg-lavender-soft' },
]

/** Three people, drawn solid as in the design. */
function PeopleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn('fill-current', className)} aria-hidden="true">
      <circle cx="12" cy="7.5" r="3.5" />
      <circle cx="4.5" cy="9.5" r="2.5" />
      <circle cx="19.5" cy="9.5" r="2.5" />
      <path d="M6 20v-2.500C6 14.500 8.700 12.500 12 12.500s6 2 6 5V20ZM0 18v-1.500C0 14.500 2 13 4.500 13c1 0 1.900.200 2.600.700C5.500 14.800 4.500 16.200 4.500 18ZM24 18v-1.500c0-2-2-3.500-4.500-3.500-1 0-1.900.200-2.600.700 1.600 1.100 2.600 2.500 2.600 4.300Z" />
    </svg>
  )
}

/** The photo with the two colour shapes from the design laid over its right side. */
function HeroPicture() {
  return (
    <div className="relative -mx-4 mt-6 lg:mx-0 lg:mt-0">
      <Media media={HERO} showCredit={false} className="aspect-[12/5] w-full rounded-card lg:aspect-[4/3]" />
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute -top-5 right-0 h-[68%] w-[27%] text-lavender"
      >
        <linearGradient id="hero-corner" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.35" stopColor="currentColor" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
        <path fill="url(#hero-corner)" d="M100 0C45 6 8 48 0 100H100Z" />
      </svg>
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-0 h-[38%] w-1/3 rounded-br-card fill-butter"
      >
        <path d="M0 100C42 82 70 44 100 0V100Z" />
      </svg>
      {HERO.credit && (
        <p className="absolute bottom-1.5 left-1.5 rounded-md bg-black/65 px-1.5 py-0.5 text-[0.6875rem] text-white">
          Photo:{' '}
          <a href={HERO.credit.url} target="_blank" rel="noreferrer" className="underline">
            {HERO.credit.name}
          </a>
        </p>
      )}
    </div>
  )
}

export function LandingScreen() {
  const signedIn = Boolean(useViewer().data)
  const primary = signedIn
    ? { href: '/home', label: 'Open RELLO' }
    : { href: '/signup', label: 'Join RELLO' }

  return (
    <div data-theme="light" className="overflow-x-clip">
      <header className="mx-auto flex max-w-xl items-center justify-between px-5 py-2 lg:max-w-6xl lg:py-5">
        <Wordmark href="/" className="h-8 lg:h-9" />
        <nav aria-label="Main" className="hidden items-center gap-2 lg:flex">
          <a href="#how" className="px-3 py-2 font-medium">
            How it works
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
        <section className="mx-auto max-w-xl px-5 lg:max-w-6xl lg:grid lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-12 lg:py-10">
          <div className="pt-3">
            <h1 className="text-[clamp(2rem,10.4vw,3.5rem)] leading-[1.08] font-bold tracking-tight lg:text-[clamp(2.75rem,4.2vw,3.5rem)]">
              Your community.
              <br />
              Your voice.
              <br />
              Your information.
            </h1>
            <p className="mt-3 text-[0.9375rem] leading-relaxed lg:mt-4 lg:text-lg">
              Discover what&rsquo;s happening around you.
              <br />
              Share what matters. Stay informed.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5 lg:mt-6 lg:gap-3">
              <ButtonLink href={primary.href} className="max-[359px]:px-3 min-[375px]:px-7 lg:min-h-13 lg:text-base">
                {primary.label}
              </ButtonLink>
              <ButtonLink href="/explore" variant="outline" className="max-[359px]:px-3 lg:min-h-13 lg:px-6 lg:text-base">
                Explore communities
              </ButtonLink>
            </div>
          </div>
          <HeroPicture />
        </section>

        <section id="how" aria-labelledby="how-title" className="mx-auto max-w-xl scroll-mt-4 px-5 pt-4 pb-10 lg:max-w-6xl lg:py-14">
          <h2 id="how-title" className="text-xl font-bold lg:text-3xl">
            How RELLO works
          </h2>
          <ol className="-mx-3 mt-3 grid grid-cols-3 divide-x divide-line lg:mx-0 lg:mt-6 lg:gap-6 lg:divide-x-0">
            {STEPS.map(({ title, text, icon: Icon, fill }) => (
              <li key={title} className="flex flex-col items-center px-1 text-center lg:card lg:items-start lg:p-6 lg:text-left">
                <span className={cn('flex size-13 items-center justify-center rounded-full lg:size-14', fill)}>
                  <Icon className="size-6" strokeWidth={2.5} aria-hidden="true" />
                </span>
                <h3 className="mt-2 max-w-32 font-sans text-[0.8125rem] leading-snug font-medium lg:mt-3 lg:max-w-none lg:font-display lg:text-xl lg:font-bold">
                  {title}
                </h3>
                <p className="mt-2 hidden text-muted lg:block">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="promo-title" className="px-5 pb-10">
          <div className="relative mx-auto max-w-xl overflow-hidden rounded-card lg:max-w-[70.5rem] border border-line bg-[#fbf3e4] px-6 pt-7 pb-32 lg:px-12 lg:py-12">
            <span aria-hidden="true" className="absolute -top-20 -right-20 size-44 rounded-full bg-butter" />
            <span aria-hidden="true" className="absolute -right-36 -bottom-24 size-80 rounded-full bg-lavender lg:size-[30rem]" />
            <span aria-hidden="true" className="absolute -bottom-52 -left-24 size-72 rounded-full bg-butter" />
            <Skyline className="absolute right-0 bottom-0 h-28 w-3/4 text-ink lg:h-52 lg:w-1/2" />
            <div className="relative max-w-lg">
              <Wordmark className="h-8 lg:h-10" />
              <h2 id="promo-title" className="mt-6 text-[2.125rem] leading-[1.1] font-bold tracking-tight lg:text-5xl">
                A stronger,
                <br />
                more informed
                <br />
                community.
              </h2>
              <p className="mt-4 max-w-56 text-base lg:max-w-none lg:text-lg">Together, we build a more connected Nigeria.</p>
              <ButtonLink href={primary.href} className="mt-5 rounded-full! px-7">
                {primary.label}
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
          <a
            href="https://www.producthunt.com/products/rello?embed=true&utm_source=badge-featured&utm_medium=badge&utm_campaign=badge-rello"
            target="_blank"
            rel="noopener noreferrer"
            className="block"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- Product Hunt's own badge, served from their site */}
            <img
              alt="RELLO on Product Hunt"
              width={250}
              height={54}
              src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1355104&theme=dark&t=1796956597712"
            />
          </a>
        </div>
      </footer>
    </div>
  )
}
