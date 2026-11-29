import { RelloError } from '../errors'

/**
 * Keeps passwords out of local storage in readable form. This protects nothing a
 * real sign-in system would: it exists so the account screens behave properly
 * until real authentication replaces the local store.
 */
export interface PasswordHash {
  salt: string
  hash: string
  iterations: number
}

const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')

const fromHex = (hex: string) =>
  Uint8Array.from(hex.match(/.{2}/g) ?? [], (pair) => Number.parseInt(pair, 16))

async function derive(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number) {
  const subtle = globalThis.crypto?.subtle
  if (!subtle) {
    throw new RelloError(
      'unsupported',
      'Accounts need a secure connection. Open RELLO over https or on localhost.',
    )
  }
  const key = await subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, [
    'deriveBits',
  ])
  const bits = await subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    key,
    256,
  )
  return toHex(new Uint8Array(bits))
}

export async function hashPassword(password: string, iterations: number): Promise<PasswordHash> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  return { salt: toHex(salt), hash: await derive(password, salt, iterations), iterations }
}

export async function passwordMatches(password: string, stored: PasswordHash): Promise<boolean> {
  return (await derive(password, fromHex(stored.salt), stored.iterations)) === stored.hash
}
