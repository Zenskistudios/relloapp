/** The two parts of the server connection that need no server. */
import { describe, expect, it } from 'vitest'
import { authError, databaseError, uploadError } from '@/data/supabase/errors'
import { blankVideoDetails, prepareFile } from '@/data/supabase/prepare'

describe('server errors', () => {
  it('shows the message our own database rules wrote, on the right field', () => {
    const error = databaseError({
      code: 'P0001',
      message: 'That username is taken.',
      details: 'taken',
      hint: 'username',
    })
    expect(error).toMatchObject({
      code: 'taken',
      message: 'That username is taken.',
      field: 'username',
    })
  })

  it('never shows the wording of an unexpected database failure', () => {
    const secret = 'relation "private.action_log" does not exist'
    for (const code of ['42P01', 'P0001', 'XX000', undefined]) {
      const error = databaseError({ code, message: secret })
      expect(error.code).toBe('storage')
      expect(error.message).not.toContain('private')
    }
  })

  it('explains a refused or ended session', () => {
    expect(databaseError({ code: '42501', message: 'permission denied' }).code).toBe('forbidden')
    expect(databaseError({ code: 'PGRST301', message: 'JWT expired' }).code).toBe('not-signed-in')
    expect(authError({ code: 'invalid_credentials', message: 'x', status: 400 }).code).toBe(
      'bad-credentials',
    )
  })

  it('recognises a lost connection', () => {
    const message = 'TypeError: Failed to fetch'
    for (const turn of [databaseError, authError, uploadError]) {
      expect(turn({ message }).message).toContain('Could not reach RELLO')
    }
  })

  it('explains refused uploads', () => {
    expect(uploadError({ message: 'new row violates row-level security policy' }).code).toBe(
      'forbidden',
    )
    expect(uploadError({ message: 'The object exceeded the maximum allowed size' }).message).toContain(
      '10MB',
    )
  })
})

/** One box of an MP4 file: four bytes of size, four of name, then what is in it. */
function box(type: string, ...contents: (Uint8Array | string)[]): Uint8Array {
  const body = Buffer.concat(contents.map((part) => Buffer.from(part)))
  const head = Buffer.alloc(8)
  head.writeUInt32BE(8 + body.length, 0)
  head.write(type, 4, 'latin1')
  return new Uint8Array(Buffer.concat([head, body]))
}

const join = (...parts: Uint8Array[]) => new Uint8Array(Buffer.concat(parts))
const text = (bytes: Uint8Array) => Buffer.from(bytes).toString('latin1')

const PLACE = '+06.5095+003.3711/'
const movie = () =>
  join(
    box('ftyp', 'isom'),
    box(
      'moov',
      box('mvhd', 'timing'),
      box('udta', box('©xyz', PLACE)),
      box('trak', box('tkhd', 'track'), box('meta', PLACE), box('mdia', box('udta', PLACE))),
    ),
    box('uuid', PLACE),
    box('mdat', 'the pictures and sound'),
  )

describe('video details', () => {
  it('removes where a video was recorded and keeps everything else in place', () => {
    const original = movie()
    const bytes = movie()
    expect(blankVideoDetails(bytes)).toBe(true)
    expect(bytes).toHaveLength(original.length)
    expect(text(bytes)).not.toContain(PLACE)
    for (const kept of ['isom', 'timing', 'track', 'the pictures and sound']) {
      expect(text(bytes).indexOf(kept)).toBe(text(original).indexOf(kept))
    }
  })

  it('refuses a file it cannot read all the way through', () => {
    expect(blankVideoDetails(new Uint8Array(Buffer.from('not a video at all')))).toBe(false)
    expect(blankVideoDetails(movie().slice(0, -3))).toBe(false)
    expect(blankVideoDetails(join(movie(), new Uint8Array(3)))).toBe(false)
    expect(blankVideoDetails(box('mdat', 'no movie box'))).toBe(false)
  })

  it('cleans the file before it is uploaded, or stops the upload', async () => {
    const clean = await prepareFile(new Blob([Buffer.from(movie())], { type: 'video/mp4' }))
    expect(await clean.text()).not.toContain(PLACE)
    await expect(prepareFile(new Blob(['broken'], { type: 'video/quicktime' }))).rejects.toThrow(
      'That video could not be read',
    )
  })
})
