import { describe, expect, it } from 'vitest'
import { encryptMessage, fromBase64Url, sendPush, toBase64Url, vapidHeader } from '../worker/webpush'

// The worked example from RFC 8291, Appendix A.
const RFC = {
  plaintext: 'When I grow up, I want to be a watermelon',
  asPrivate: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw',
  asPublic: 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8',
  uaPublic: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
  auth: 'BTBZMqHH6r4Tts7J_aSIgg',
  salt: 'DGv6ra1nlYgDCS1FRnbzlw',
  // The RFC prints the 86-byte header and the ciphertext as two separate base64 strings.
  header:
    'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8',
  ciphertext:
    '8pfeW0KbunFT06SuDKoJH9Ql87S1QUrdirN6GcG7sFz1y1sqLgVi1VhjVkHsUoEsbI_0LpXMuGvnzQ',
}

describe('encryptMessage', () => {
  it('produces exactly the message in the RFC 8291 example', async () => {
    const point = fromBase64Url(RFC.asPublic)
    const body = await encryptMessage(
      { p256dh: RFC.uaPublic, auth: RFC.auth },
      new TextEncoder().encode(RFC.plaintext),
      {
        salt: fromBase64Url(RFC.salt),
        serverKey: {
          kty: 'EC',
          crv: 'P-256',
          x: toBase64Url(point.slice(1, 33)),
          y: toBase64Url(point.slice(33, 65)),
          d: RFC.asPrivate,
        },
      },
    )
    const expected = new Uint8Array([...fromBase64Url(RFC.header), ...fromBase64Url(RFC.ciphertext)])
    expect(Array.from(body)).toEqual(Array.from(expected))
  })

  it('gives a different message each time', async () => {
    const sub = { p256dh: RFC.uaPublic, auth: RFC.auth }
    const a = await encryptMessage(sub, new Uint8Array([1]))
    const b = await encryptMessage(sub, new Uint8Array([1]))
    expect(toBase64Url(a)).not.toBe(toBase64Url(b))
  })
})

describe('vapidHeader', () => {
  it('signs a token that the public key accepts', async () => {
    const pair = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])) as CryptoKeyPair
    const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey)
    const raw = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey))
    const publicKey = toBase64Url(raw)
    const header = await vapidHeader('https://push.example/abc', { publicKey, privateKey: jwk.d!, subject: 'https://rello.test' }, 1_000_000)
    const token = /t=([^,]+)/.exec(header)![1]!
    const [head, claims, sig] = token.split('.') as [string, string, string]
    expect(JSON.parse(atob(head.replace(/-/g, '+').replace(/_/g, '/')))).toEqual({ typ: 'JWT', alg: 'ES256' })
    expect(JSON.parse(atob(claims.replace(/-/g, '+').replace(/_/g, '/')))).toEqual({
      aud: 'https://push.example',
      exp: 1000 + 43200,
      sub: 'https://rello.test',
    })
    const ok = await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      pair.publicKey,
      fromBase64Url(sig),
      new TextEncoder().encode(`${head}.${claims}`),
    )
    expect(ok).toBe(true)
    expect(header).toContain(`k=${publicKey}`)
  })
})

describe('sendPush', () => {
  const keysPair = async () => {
    const pair = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])) as CryptoKeyPair
    return {
      publicKey: toBase64Url(new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey))),
      privateKey: (await crypto.subtle.exportKey('jwk', pair.privateKey)).d!,
      subject: 'https://rello.test',
    }
  }
  const sub = { endpoint: 'https://push.example/abc', p256dh: RFC.uaPublic, auth: RFC.auth }

  it('reports sent, gone and failed', async () => {
    const keys = await keysPair()
    const reply = (status: number) => (async () => new Response(null, { status })) as unknown as typeof fetch
    expect(await sendPush(sub, { a: 1 }, keys, reply(201))).toBe('sent')
    expect(await sendPush(sub, { a: 1 }, keys, reply(410))).toBe('gone')
    expect(await sendPush(sub, { a: 1 }, keys, reply(500))).toBe('failed')
    expect(await sendPush(sub, { a: 1 }, keys, (async () => Promise.reject(new Error('x'))) as unknown as typeof fetch)).toBe('failed')
  })
  it('refuses a non-https address', async () => {
    const keys = await keysPair()
    expect(await sendPush({ ...sub, endpoint: 'http://x.test/a' }, {}, keys)).toBe('failed')
  })
})
