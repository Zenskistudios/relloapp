/** Turns what the server says into a message that can be shown as it is. */
import { RelloError, type RelloErrorCode } from '../errors'

/** The parts of a Supabase database, sign-in or storage error that are used. */
export interface ServerError {
  message: string
  code?: string | undefined
  /** The database functions put a RelloErrorCode here. */
  details?: string | null | undefined
  /** And the name of the form field, if any, here. */
  hint?: string | null | undefined
  status?: number | undefined
}

const OUR_CODES: ReadonlySet<string> = new Set<RelloErrorCode>([
  'not-signed-in',
  'forbidden',
  'not-found',
  'invalid',
  'taken',
  'bad-credentials',
  'storage',
  'unsupported',
])

export const unreachable = () =>
  new RelloError('storage', 'Could not reach RELLO. Check your connection and try again.')

const isNetworkFailure = (error: ServerError) =>
  /failed to fetch|fetch failed|networkerror|load failed|network request failed/i.test(error.message)

export function databaseError(error: ServerError): RelloError {
  if (isNetworkFailure(error)) return unreachable()

  // Raised on purpose by our own functions and limits.
  if (error.code === 'P0001' && error.details && OUR_CODES.has(error.details)) {
    return new RelloError(error.details as RelloErrorCode, error.message, error.hint || undefined)
  }

  switch (error.code) {
    case 'PGRST301':
    case 'PGRST302':
    case 'PGRST303':
      return new RelloError('not-signed-in', 'You have been signed out. Sign in again.')
    case '42501':
      return new RelloError('forbidden', 'You are not allowed to do that.')
    case '23505':
      return new RelloError('taken', 'That has already been done.')
    case '23503':
      return new RelloError('not-found', 'That no longer exists.')
    case '23514':
    case '22001':
    case '22P02':
      return new RelloError('invalid', 'Something you entered is too long or not allowed.')
    // The app and the database are not the same version.
    case '42883':
    case 'PGRST202':
      return new RelloError('storage', 'RELLO is being updated. Try again shortly.')
    default:
      return new RelloError('storage', 'Something went wrong on our side. Please try again.')
  }
}

export function authError(error: ServerError): RelloError {
  if (isNetworkFailure(error) || error.status === 0) return unreachable()

  switch (error.code) {
    case 'invalid_credentials':
      return new RelloError('bad-credentials', 'Email or password is incorrect.')
    case 'email_not_confirmed':
      return new RelloError(
        'forbidden',
        'Confirm your email first: open the link we sent you, then sign in.',
      )
    case 'user_already_exists':
    case 'email_exists':
      return new RelloError(
        'taken',
        'There is already an account with that email. Sign in instead.',
        'email',
      )
    case 'email_address_invalid':
      return new RelloError('invalid', 'That email address cannot be used.', 'email')
    case 'email_address_not_authorized':
      return new RelloError('unsupported', 'RELLO cannot send email to that address yet.')
    case 'weak_password':
      return new RelloError('invalid', 'Choose a stronger password.', 'password')
    case 'same_password':
      return new RelloError('invalid', 'Choose a password you are not already using.', 'newPassword')
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return new RelloError('invalid', 'Too many tries. Wait a few minutes and try again.')
    case 'signup_disabled':
    case 'email_provider_disabled':
    case 'provider_disabled':
      return new RelloError('unsupported', 'That way of signing in is switched off.')
    case 'session_not_found':
    case 'session_expired':
      return new RelloError('not-signed-in', 'You have been signed out. Sign in again.')
    case 'reauthentication_needed':
      return new RelloError('forbidden', 'Sign out, sign in again, then retry.')
    default:
      return new RelloError('storage', 'Something went wrong signing in. Please try again.')
  }
}

export function uploadError(error: ServerError): RelloError {
  if (isNetworkFailure(error)) return unreachable()
  if (/row-level security|unauthorized|not authorized/i.test(error.message)) {
    return new RelloError(
      'forbidden',
      'You cannot upload more files right now. Try again tomorrow.',
      'media',
    )
  }
  if (/maximum allowed size|too large/i.test(error.message)) {
    return new RelloError('invalid', 'That file is bigger than 10MB. Choose a smaller one.', 'media')
  }
  return new RelloError('storage', 'That file could not be uploaded. Please try again.', 'media')
}
