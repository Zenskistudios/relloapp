'use client'

import { Button, ButtonLink } from '@/components/ui/Button'

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main role="alert" className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="max-w-sm text-muted">This screen could not be shown. Your saved data has not been changed.</p>
      <div className="flex gap-2">
        <Button onClick={reset}>Try again</Button>
        <ButtonLink href="/home" variant="outline">
          Go to the feed
        </ButtonLink>
      </div>
    </main>
  )
}
