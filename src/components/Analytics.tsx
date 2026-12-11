import Script from 'next/script'
import { ANALYTICS_TOKEN } from '@/lib/backend'

/**
 * A visitor counter that sets no cookies and does not follow people between websites.
 * It loads only when a token is set in .env.production.
 */
export function Analytics() {
  if (!ANALYTICS_TOKEN) return null
  return (
    <Script
      defer
      src="https://static.cloudflareinsights.com/beacon.min.js"
      data-cf-beacon={JSON.stringify({ token: ANALYTICS_TOKEN })}
      strategy="afterInteractive"
    />
  )
}
