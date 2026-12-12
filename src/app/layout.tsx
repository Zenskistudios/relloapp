import '@fontsource-variable/inter'
import '@fontsource-variable/plus-jakarta-sans'
import type { Metadata, Viewport } from 'next'
import { HistoryTracker } from '@/components/layout/history'
import { ToastProvider } from '@/components/ui/Toast'
import { Analytics } from '@/components/Analytics'
import { LanguageSync } from '@/features/settings/LanguageSync'
import { ThemeSync } from '@/features/settings/ThemeSync'
import { THEME_SCRIPT } from '@/lib/theme'
import { ServiceWorker } from '@/features/pwa/ServiceWorker'
import './globals.css'

const DESCRIPTION = 'Discover, publish and discuss information about your community. Nigeria first.'

export const metadata: Metadata = {
  metadataBase: new URL('https://smallbiztoolkitech.com'),
  title: { default: 'RELLO — Your community. Your voice. Your information.', template: '%s — RELLO' },
  description: DESCRIPTION,
  openGraph: {
    type: 'website',
    siteName: 'RELLO',
    title: 'RELLO — Your community. Your voice. Your information.',
    description: DESCRIPTION,
    images: [{ url: '/og.png', width: 1200, height: 630, alt: 'RELLO' }],
  },
  twitter: { card: 'summary_large_image', images: ['/og.png'] },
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
        <LanguageSync />
        <Analytics />
        <ToastProvider>{children}</ToastProvider>
        <HistoryTracker />
        <ServiceWorker />
      </body>
    </html>
  )
}
