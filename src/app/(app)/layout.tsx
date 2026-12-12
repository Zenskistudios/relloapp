import { AppShell } from '@/components/layout/AppShell'
import { AutoAreaSync } from '@/features/settings/AutoAreaSync'
import { RadioProvider } from '@/features/radio/RadioProvider'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <RadioProvider>
      <AutoAreaSync />
      <AppShell>{children}</AppShell>
    </RadioProvider>
  )
}
