import { OldAddress } from '@/components/layout/OldAddress'
import { ButtonLink } from '@/components/ui/Button'
import { Wordmark } from '@/components/ui/Wordmark'

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
      <OldAddress />
      <Wordmark href="/" className="text-4xl" />
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="text-muted">There is nothing at this address.</p>
      <div className="flex gap-2">
        <ButtonLink href="/home">Go to the feed</ButtonLink>
        <ButtonLink href="/explore" variant="outline">
          Search
        </ButtonLink>
      </div>
    </main>
  )
}
