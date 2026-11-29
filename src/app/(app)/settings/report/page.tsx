import type { Metadata } from 'next'
import { PageHeader } from '@/components/layout/PageHeader'
import { ReportProblem } from '@/features/settings/ReportProblem'

export const metadata: Metadata = { title: 'Report a problem' }

export default function Page() {
  return (
    <>
      <PageHeader title="Report a problem" back="/settings" />
      <ReportProblem />
    </>
  )
}
