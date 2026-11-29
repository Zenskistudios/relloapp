import { X } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { Wordmark } from '@/components/ui/Wordmark'

export function AuthScreen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="relative min-h-dvh overflow-hidden px-5 py-10">
      <div
        aria-hidden="true"
        className="absolute -top-24 -right-24 size-56 rounded-full bg-lavender lg:-top-40 lg:-right-32 lg:size-[28rem]"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-40 -left-32 hidden size-[26rem] rounded-full bg-butter lg:block"
      />
      <Link
        href="/home"
        aria-label="Close and read RELLO"
        className="absolute top-3 right-3 flex size-11 items-center justify-center rounded-full hover:bg-black/10"
      >
        <X className="size-6" aria-hidden="true" />
      </Link>
      <div className="relative mx-auto w-full max-w-sm pt-6">
        <Wordmark href="/" className="text-5xl" />
        <h1 className="mt-2 text-xl font-semibold">{title}</h1>
        <div className="mt-6">{children}</div>
      </div>
    </main>
  )
}
