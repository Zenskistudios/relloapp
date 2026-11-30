/** Checks both repositories make before saving anything. */
import { LIMITS } from '@/lib/limits'
import { isKnownLocation } from '@/lib/locations'
import {
  bioError,
  characterCount,
  displayNameError,
  isCategoryId,
  storyError,
  usernameError,
  validatePost,
} from '@/lib/validation'
import { RelloError } from './errors'
import { REPORT_REASONS, type PostInput, type ProfileInput, type ReportInput, type StoryInput } from './types'

export const signedOut = () => new RelloError('not-signed-in', 'Sign in to do that.')
export const missing = (what: string) =>
  new RelloError('not-found', `That ${what} no longer exists.`)

export function invalidIf(message: string | undefined, field?: string): void {
  if (message) throw new RelloError('invalid', message, field)
}

/** A place must come from the list, unless it is the one already saved. */
export function assertLocation(location: string | null, current: string | null) {
  if (location === null || location === current || isKnownLocation(location)) return
  throw new RelloError('invalid', 'Choose a place from the list.', 'location')
}

export function assertPost(input: PostInput, currentLocation: string | null) {
  const errors = validatePost(input)
  invalidIf(errors.headline, 'headline')
  invalidIf(errors.body, 'body')
  invalidIf(errors.category, 'category')
  assertLocation(input.location, currentLocation)
}

export function assertStory(input: StoryInput) {
  invalidIf(storyError(input.text, input.media !== null), 'text')
  invalidIf(isCategoryId(input.category) ? undefined : 'Select a category.', 'category')
  assertLocation(input.location, null)
}

export function assertProfile(input: ProfileInput, currentLocation: string | null) {
  invalidIf(displayNameError(input.displayName), 'displayName')
  invalidIf(usernameError(input.username), 'username')
  invalidIf(bioError(input.bio), 'bio')
  assertLocation(input.location, currentLocation)
}

export function assertReport(input: ReportInput) {
  invalidIf(REPORT_REASONS.includes(input.reason) ? undefined : 'Choose a reason.', 'reason')
  invalidIf(
    characterCount(input.details.trim()) > LIMITS.reportDetails.max
      ? `Use ${LIMITS.reportDetails.max} characters or fewer.`
      : undefined,
    'details',
  )
}
