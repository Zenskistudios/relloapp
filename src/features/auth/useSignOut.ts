'use client'

import { useRouter } from 'next/navigation'
import { useToast } from '@/components/ui/Toast'
import { useAction } from './useAction'

export function useSignOut() {
  const act = useAction()
  const router = useRouter()
  const toast = useToast()

  return async () => {
    // Leave first, so a screen that needs an account does not flash its sign-in prompt.
    router.push('/home')
    if (await act((repository) => repository.signOut())) toast('You are signed out.')
  }
}
