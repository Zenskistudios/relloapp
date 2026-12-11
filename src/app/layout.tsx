import '@fontsource-variable/inter'
import '@fontsource-variable/plus-jakarta-sans'
import type { Metadata, Viewport } from 'next'
import { HistoryTracker } from '@/components/layout/history'
import { ToastProvider } from '@/components/ui/Toast'
import { Analytics } from '@/components/Analytics'
import { ThemeSync } from '@/features/settings/ThemeSync'
import { THEME_SCRIPT } from '@/lib/theme'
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
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f8f6f1' },
    { media: '(prefers-color-scheme: dark)', color: '#131211' },
  ],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-NG" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <ThemeSync />
        <Analytics />
        <ToastProvider>{children}</ToastProvider>
        <HistoryTracker />
        <ServiceWorker />
      </body>
    </html>
  )
}
