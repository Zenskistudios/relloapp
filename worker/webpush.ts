// Sends a Web Push message with nothing but the browser's own crypto: the message is
// encrypted for one phone (RFC 8291) and signed as RELLO (VAPID, RFC 8292).

const enc = new TextEncoder()
type Bytes = Uint8Array<ArrayBuffer>

export const fromBase64Url = (text: string): Uint8Array<ArrayBuffer> => {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(text.length / 4) * 4, '=')
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
}

export const toBase64Url = (bytes: Uint8Array): string =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

const join = (...parts: Uint8Array[]): Uint8Array<ArrayBuffer> => {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0))
  let at = 0
  for (const part of parts) {
    out.set(part, at)
    at += part.length
  }
  return out
}

const hkdf = async (salt: BufferSource, key: BufferSource, info: BufferSource, bytes: number) => {
  const base = await crypto.subtle.importKey('raw', key, 'HKDF', false, ['deriveBits'])
  return new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, base, bytes * 8),
  )
}

export interface Subscription {
  endpoint: string
  p256dh: string
  auth: string
}

/** The two things that are random in each message. Tests pin them to check the RFC example. */
export interface Randomness {
  salt?: Uint8Array<ArrayBuffer>
  /** The one-time key pair, as a private JWK. */
  serverKey?: JsonWebKey
}

/** Encrypts a message for one phone. Returns the body to POST. */
export async function encryptMessage(
  subscription: Pick<Subscription, 'p256dh' | 'auth'>,
  message: Uint8Array<ArrayBuffer>,
  random: Randomness = {},
): Promise<Uint8Array<ArrayBuffer>> {
  const phonePublic = fromBase64Url(subscription.p256dh)
  const authSecret = fromBase64Url(subscription.auth)
  const salt: Bytes = (random.salt as Bytes | undefined) ?? crypto.getRandomValues(new Uint8Array(16))

  const serverPair = random.serverKey
    ? {
        privateKey: await crypto.subtle.importKey('jwk', random.serverKey, { name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']),
        publicKey: await crypto.subtle.importKey(
          'jwk',
          { kty: 'EC', crv: 'P-256', x: random.serverKey.x, y: random.serverKey.y },
          { name: 'ECDH', namedCurve: 'P-256' },
          true,
          [],
        ),
      }
    : ((await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])) as CryptoKeyPair)
  const serverPublic = new Uint8Array(await crypto.subtle.exportKey('raw', serverPair.publicKey))

  const phoneKey = await crypto.subtle.importKey('raw', phonePublic, { name: 'ECDH', namedCurve: 'P-256' }, false, [])
  const shared = new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'ECDH', public: phoneKey }, serverPair.privateKey, 256),
  )

  const keyInfo = join(enc.encode('WebPush: info\0'), phonePublic, serverPublic)
  const secret = await hkdf(authSecret, shared, keyInfo, 32)
  const contentKey = await hkdf(salt, secret, enc.encode('Content-Encoding: aes128gcm\0'), 16)
  const nonce = await hkdf(salt, secret, enc.encode('Content-Encoding: nonce\0'), 12)

  const key = await crypto.subtle.importKey('raw', contentKey, 'AES-GCM', false, ['encrypt'])
  // 0x02 marks the last (and only) record.
  const sealed = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, join(message, new Uint8Array([2]))),
  )

  const header = new Uint8Array(4 + 1)
  new DataView(header.buffer).setUint32(0, 4096)
  header[4] = serverPublic.length
  return join(salt, header, serverPublic, sealed)
}

/** The "Authorization" header that tells the push service this message is from RELLO. */
export async function vapidHeader(
  endpoint: string,
  keys: { publicKey: string; privateKey: string; subject: string },
  now = Date.now(),
): Promise<string> {
  const point = fromBase64Url(keys.publicKey)
  const signingKey = await crypto.subtle.importKey(
    'jwk',
    {
      kty: 'EC',
      crv: 'P-256',
      x: toBase64Url(point.slice(1, 33)),
      y: toBase64Url(point.slice(33, 65)),
      d: keys.privateKey,
    },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  )
  const part = (value: object) => toBase64Url(enc.encode(JSON.stringify(value)))
  const unsigned = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({
    aud: new URL(endpoint).origin,
    exp: Math.floor(now / 1000) + 12 * 60 * 60,
    sub: keys.subject,
  })}`
  const signature = new Uint8Array(
    await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, signingKey, enc.encode(unsigned)),
  )
  return `vapid t=${unsigned}.${toBase64Url(signature)}, k=${keys.publicKey}`
}

export type SendResult = 'sent' | 'gone' | 'failed'

/** Sends one message. "gone" means the phone has turned alerts off or removed the app. */
export async function sendPush(
  subscription: Subscription,
  message: object,
  keys: { publicKey: string; privateKey: string; subject: string },
  send: typeof fetch = fetch,
): Promise<SendResult> {
  try {
    const url = new URL(subscription.endpoint)
    if (url.protocol !== 'https:') return 'failed'
    const response = await send(subscription.endpoint, {
      method: 'POST',
      headers: {
        authorization: await vapidHeader(subscription.endpoint, keys),
        'content-encoding': 'aes128gcm',
        'content-type': 'application/octet-stream',
        ttl: String(60 * 60 * 6),
        urgency: 'normal',
      },
      body: await encryptMessage(subscription, enc.encode(JSON.stringify(message))),
    })
    if (response.status === 404 || response.status === 410) return 'gone'
    return response.ok ? 'sent' : 'failed'
  } catch {
    return 'failed'
  }
}
