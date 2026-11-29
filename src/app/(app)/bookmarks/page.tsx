import type { Metadata } from 'next'
import { BookmarksScreen } from '@/features/profile/BookmarksScreen'

export const metadata: Metadata = { title: 'Bookmarks' }

export default function Page() {
  return <BookmarksScreen />
}
