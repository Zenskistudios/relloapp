'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useCallback } from 'react'
import { useToast } from '@/components/ui/Toast'
import { RelloError, messageFor } from '@/data/errors'
import { useRepository } from '@/data/hooks'
import type { RelloRepository } from '@/data/repository'
import { signInHref } from '@/lib/navigation'

/**
 * Runs a one-tap change (like, bookmark, delete…). A signed-out person is taken to
 * sign in and brought back; other failures are shown. Resolves to true on success.
 */
export function useAction() {
  const repository = useRepository()
  const router = useRouter()
  const pathname = usePathname()
  const toast = useToast()

  return useCallback(
    async (change: (repository: RelloRepository) => Promise<unknown>): Promise<boolean> => {
      if (!repository) return false
      try {
        await change(repository)
        return true
      } catch (error) {
        if (error instanceof RelloError && error.code === 'not-signed-in') {
          router.push(signInHref(pathname + window.location.search))
        } else {
          toast(messageFor(error))
        }
        return false
      }
    },
    [repository, router, pathname, toast],
  )
}
