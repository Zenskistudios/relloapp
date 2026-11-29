export type RelloErrorCode =
  | 'not-signed-in'
  | 'forbidden'
  | 'not-found'
  | 'invalid'
  | 'taken'
  | 'bad-credentials'
  | 'storage'
  | 'unsupported'

/** An error whose message is written to be shown to the person using the app. */
export class RelloError extends Error {
  readonly code: RelloErrorCode
  /** The form field the problem belongs to, when there is one. */
  readonly field: string | undefined

  constructor(code: RelloErrorCode, message: string, field?: string) {
    super(message)
    this.name = 'RelloError'
    this.code = code
    this.field = field
  }
}

export function messageFor(error: unknown): string {
  if (error instanceof RelloError) return error.message
  return 'Something went wrong. Please try again.'
}
