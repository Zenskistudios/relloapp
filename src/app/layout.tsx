import '@fontsource-variable/inter'
import '@fontsource-variable/space-grotesk'
import type { Metadata, Viewport } from 'next'
import { HistoryTracker } from '@/components/layout/history'
import { ToastProvider } from '@/components/ui/Toast'
import { ServiceWorker } from '@/features/pwa/ServiceWorker'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'RELLO — Your community. Your voice. Your information.', template: '%s — RELLO' },
  description:
    'Discover, publish and discuss information about your community. Nigeria first.',
  applicationName: 'RELLO',
  appleWebApp: { capable: true, title: 'RELLO', statusBarStyle: 'default' },
}

export const viewport: Viewport = {
  themeColor: '#f6f0e5',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-NG">
      <body>
        <ToastProvider>{children}</ToastProvider>
        <HistoryTracker />
        <ServiceWorker />
      </body>
    </html>
  )
}
