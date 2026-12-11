import { AppShell } from '@/components/layout/AppShell'
import { RadioProvider } from '@/features/radio/RadioProvider'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <RadioProvider>
      <AppShell>{children}</AppShell>
    </RadioProvider>
  )
}
