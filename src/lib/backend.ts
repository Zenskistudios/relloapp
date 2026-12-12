/**
 * Which server the app was built to use. Without these two settings it keeps
 * everything in the visitor's own browser (see data/local).
 *
 * Only the publishable key belongs here. It is meant to be public: the database
 * rules decide what it may do.
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? ''
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? ''

if (key.startsWith('sb_secret_')) {
  throw new Error('Use the Supabase publishable key. A secret key must never reach the browser.')
}

export const SUPABASE = url && key ? { url, key } : null

/** True when what people save is seen by other people. */
export const IS_SHARED = SUPABASE !== null

/**
 * Email and password accounts need an email-sending service set up in Supabase
 * first, so they stay off until this is switched on.
 */
/**
 * Cloudflare Web Analytics token. Public by design, like the other values in
 * .env.production. Leave it empty and no visitor counter is loaded.
 */
export const ANALYTICS_TOKEN = process.env.NEXT_PUBLIC_CF_ANALYTICS_TOKEN?.trim() ?? ''

/** Public by design: it only lets this site ask phones for permission to send alerts. */
export const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() ?? ''

export const EMAIL_SIGN_IN = process.env.NEXT_PUBLIC_RELLO_EMAIL_SIGNIN === 'on'

/** The ways in that the sign-in screens offer. */
export const SIGN_IN = { email: !IS_SHARED || EMAIL_SIGN_IN, demo: !IS_SHARED }
