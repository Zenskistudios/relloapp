import type { Metadata } from 'next'
import { EditScreen } from '@/features/posts/CreateScreen'

export const metadata: Metadata = { title: 'Edit post' }

export default async function Page({ params }: PageProps<'/post/[id]/edit'>) {
  const { id } = await params
  return <EditScreen id={decodeURIComponent(id)} />
}
