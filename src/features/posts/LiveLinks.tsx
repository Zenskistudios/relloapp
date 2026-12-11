import { Activity, Radio } from 'lucide-react'
import Link from 'next/link'

const link =
  'card flex min-h-14 items-center gap-3 px-3.5 transition hover:border-ink/30 active:scale-[0.99]'

/** Two doors from Home to the live board and the radio, which are not in the phone menu. */
export function LiveLinks() {
  return (
    <nav aria-label="Live" className="grid grid-cols-2 gap-3">
      <Link href="/trends" className={link}>
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-lavender">
          <Activity className="size-5" aria-hidden="true" />
        </span>
        <span className="font-semibold">Live now</span>
      </Link>
      <Link href="/radio" className={link}>
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-butter">
          <Radio className="size-5" aria-hidden="true" />
        </span>
        <span className="font-semibold">Live radio</span>
      </Link>
    </nav>
  )
}
