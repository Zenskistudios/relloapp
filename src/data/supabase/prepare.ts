/**
 * Cameras write hidden details into files, including where they were taken.
 * These are removed on the person's own device, before anything is uploaded.
 */
import { RelloError } from '../errors'

const MAX_SIDE = 2048

/** Draws the picture again, which keeps what is visible and nothing else. */
async function redraw(file: Blob): Promise<Blob> {
  const unreadable = new RelloError(
    'invalid',
    'That picture could not be read. Choose another.',
    'media',
  )
  let picture: ImageBitmap
  try {
    picture = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw unreadable
  }
  try {
    const scale = Math.min(1, MAX_SIDE / Math.max(picture.width, picture.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(picture.width * scale))
    canvas.height = Math.max(1, Math.round(picture.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw unreadable
    // JPEG has no transparency: see-through areas become white.
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(picture, 0, 0, canvas.width, canvas.height)
    const result = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.85),
    )
    if (!result) throw unreadable
    return result
  } finally {
    picture.close()
  }
}

/** Boxes in MP4 and MOV files that only describe the recording. */
const DESCRIPTIVE = new Set(['udta', 'meta', 'uuid'])
/** Boxes that can hold descriptive boxes inside them. */
const CONTAINERS = new Set(['moov', 'trak', 'mdia'])

/**
 * Blanks the descriptive boxes of an MP4 or MOV file in place. Each becomes an
 * empty "free" box of the same size, so nothing else in the file moves.
 * Returns false when the file does not have the expected structure.
 */
export function blankVideoDetails(bytes: Uint8Array): boolean {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let sawMovie = false

  const walk = (start: number, end: number, top: boolean): boolean => {
    let at = start
    while (at + 8 <= end) {
      let size = view.getUint32(at)
      const type = String.fromCharCode(...bytes.subarray(at + 4, at + 8))
      let header = 8
      if (size === 1) {
        if (at + 16 > end) return false
        size = Number(view.getBigUint64(at + 8))
        header = 16
      } else if (size === 0) {
        size = end - at
      }
      if (size < header || at + size > end) return false

      if (DESCRIPTIVE.has(type)) {
        bytes.set([0x66, 0x72, 0x65, 0x65], at + 4) // "free"
        bytes.fill(0, at + header, at + size)
      } else if (CONTAINERS.has(type)) {
        if (top && type === 'moov') sawMovie = true
        if (!walk(at + header, at + size, false)) return false
      }
      at += size
    }
    // A few spare bytes are allowed inside a box, but not at the end of the file.
    return !top || at === end
  }

  return walk(0, bytes.length, true) && sawMovie
}

export async function prepareFile(file: Blob): Promise<Blob> {
  switch (file.type) {
    case 'image/jpeg':
    case 'image/png':
    case 'image/webp':
      return redraw(file)
    case 'video/mp4':
    case 'video/quicktime': {
      const bytes = new Uint8Array(await file.arrayBuffer())
      if (!blankVideoDetails(bytes)) {
        throw new RelloError('invalid', 'That video could not be read. Choose another.', 'media')
      }
      return new Blob([bytes], { type: file.type })
    }
    default:
      // GIF and WebM files do not normally record a place.
      return file
  }
}
