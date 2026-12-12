import { VAPID_PUBLIC_KEY } from '@/lib/backend'

/** True when this browser can receive alerts and the site has been set up to send them. */
export const pushSupported = () =>
  VAPID_PUBLIC_KEY !== '' &&
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window

const toBytes = (text: string) => {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(text.length / 4) * 4, '=')
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
}

const toText = (buffer: ArrayBuffer | null) =>
  buffer
    ? btoa(String.fromCharCode(...new Uint8Array(buffer)))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '')
    : ''

export const PUSH_AREA_KEY = 'rello-push-area'

export function pushKeys(subscription: PushSubscription) {
  const p256dh = toText(subscription.getKey('p256dh'))
  const auth = toText(subscription.getKey('auth'))
  return p256dh && auth ? { endpoint: subscription.endpoint, p256dh, auth } : null
}

export async function currentPushSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.ready
  return registration.pushManager.getSubscription()
}

export type PushAnswer =
  | { ok: true; endpoint: string; p256dh: string; auth: string }
  | { ok: false; reason: 'denied' | 'failed' }

/** Asks the phone's permission (only when called) and creates the alert address for this phone. */
export async function subscribeThisPhone(): Promise<PushAnswer> {
  try {
    if ((await Notification.requestPermission()) !== 'granted') return { ok: false, reason: 'denied' }
    const registration = await navigator.serviceWorker.ready
    const subscription =
      (await registration.pushManager.getSubscription()) ??
      (await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: toBytes(VAPID_PUBLIC_KEY),
      }))
    const p256dh = toText(subscription.getKey('p256dh'))
    const auth = toText(subscription.getKey('auth'))
    if (!p256dh || !auth) return { ok: false, reason: 'failed' }
    return { ok: true, endpoint: subscription.endpoint, p256dh, auth }
  } catch {
    return { ok: false, reason: 'failed' }
  }
}

export async function unsubscribeThisPhone(): Promise<string | null> {
  const subscription = await currentPushSubscription()
  if (!subscription) return null
  const { endpoint } = subscription
  await subscription.unsubscribe()
  return endpoint
}
