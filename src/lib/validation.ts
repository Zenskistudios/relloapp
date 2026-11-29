import { CATEGORY_IDS, type CategoryId, type MediaKind } from '@/data/types'
import { IMAGE_TYPES, LIMITS, VIDEO_TYPES } from './limits'

/**
 * Used by the forms (to show problems as the person types) and by the data layer
 * (so nothing invalid is saved even if a form misses it). A backend must repeat
 * these checks; checks in the browser are for convenience only.
 */

export type Errors<Field extends string> = Partial<Record<Field, string>>

export const hasErrors = (errors: object) => Object.keys(errors).length > 0

export const normaliseUsername = (value: string) => value.trim().replace(/^@/, '').toLowerCase()
export const normaliseEmail = (value: string) => value.trim().toLowerCase()

/** Counts what a person would call characters, so one emoji counts once. */
export const characterCount = (value: string) => Array.from(value).length

export function displayNameError(value: string): string | undefined {
  const length = characterCount(value.trim())
  const { min, max } = LIMITS.displayName
  if (length === 0) return 'Enter your display name.'
  if (length < min) return `Use at least ${min} characters.`
  if (length > max) return `Use ${max} characters or fewer.`
}

const RESERVED_USERNAMES = new Set(['rello', 'admin', 'support', 'moderator', 'official', 'help'])

export function usernameError(value: string): string | undefined {
  const name = normaliseUsername(value)
  const { min, max } = LIMITS.username
  if (!name) return 'Choose a username.'
  if (name.length < min) return `Use at least ${min} characters.`
  if (name.length > max) return `Use ${max} characters or fewer.`
  if (!/^[a-z0-9_]+$/.test(name)) return 'Use only letters, numbers and underscores.'
  if (RESERVED_USERNAMES.has(name)) return 'That username is reserved.'
}

export function emailError(value: string): string | undefined {
  const email = normaliseEmail(value)
  if (!email) return 'Enter your email address.'
  if (email.length > LIMITS.email.max || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return 'Enter a valid email address, like name@example.com.'
  }
}

export function newPasswordError(value: string): string | undefined {
  const { min, max } = LIMITS.password
  if (!value) return 'Choose a password.'
  if (value.length < min) return `Use at least ${min} characters.`
  if (value.length > max) return `Use ${max} characters or fewer.`
  if (!/[a-z]/i.test(value) || !/\d/.test(value)) return 'Include at least one letter and one number.'
}

export type SignUpField = 'displayName' | 'username' | 'email' | 'password' | 'confirmPassword'

export function validateSignUp(values: Record<SignUpField, string>): Errors<SignUpField> {
  return compact({
    displayName: displayNameError(values.displayName),
    username: usernameError(values.username),
    email: emailError(values.email),
    password: newPasswordError(values.password),
    confirmPassword: !values.confirmPassword
      ? 'Type your password again.'
      : values.confirmPassword !== values.password
        ? 'The passwords do not match.'
        : undefined,
  })
}

export function validateSignIn(values: { email: string; password: string }) {
  return compact({
    email: emailError(values.email),
    password: values.password ? undefined : 'Enter your password.',
  })
}

export type PasswordChangeField = 'currentPassword' | 'newPassword' | 'confirmPassword'

export function validatePasswordChange(
  values: Record<PasswordChangeField, string>,
): Errors<PasswordChangeField> {
  return compact({
    currentPassword: values.currentPassword ? undefined : 'Enter your current password.',
    newPassword:
      newPasswordError(values.newPassword) ??
      (values.newPassword === values.currentPassword
        ? 'Choose a password you are not already using.'
        : undefined),
    confirmPassword: !values.confirmPassword
      ? 'Type your new password again.'
      : values.confirmPassword !== values.newPassword
        ? 'The passwords do not match.'
        : undefined,
  })
}

function maxLengthError(value: string, max: number): string | undefined {
  if (characterCount(value.trim()) > max) return `Use ${max} characters or fewer.`
}

export const isCategoryId = (value: unknown): value is CategoryId =>
  (CATEGORY_IDS as readonly unknown[]).includes(value)

export type PostField = 'headline' | 'body' | 'category'

export function validatePost(values: {
  headline: string
  body: string
  category: CategoryId | null
}): Errors<PostField> {
  return compact({
    headline: maxLengthError(values.headline, LIMITS.headline.max),
    body: !values.body.trim()
      ? 'Write what is happening.'
      : maxLengthError(values.body, LIMITS.postBody.max),
    category: isCategoryId(values.category) ? undefined : 'Select a category.',
  })
}

export function commentError(value: string): string | undefined {
  if (!value.trim()) return 'Write a comment first.'
  return maxLengthError(value, LIMITS.comment.max)
}

export const bioError = (value: string) => maxLengthError(value, LIMITS.bio.max)

export function storyError(text: string, hasMedia: boolean): string | undefined {
  if (!text.trim() && !hasMedia) return 'Add some words, a photo or a video.'
  return maxLengthError(text, LIMITS.storyText.max)
}

export function mediaKindOf(mimeType: string): MediaKind | null {
  if ((IMAGE_TYPES as readonly string[]).includes(mimeType)) return 'image'
  if ((VIDEO_TYPES as readonly string[]).includes(mimeType)) return 'video'
  return null
}

export function mediaError(
  file: { type: string; size: number },
  { imagesOnly = false }: { imagesOnly?: boolean } = {},
): string | undefined {
  const kind = mediaKindOf(file.type)
  if (!kind || (imagesOnly && kind !== 'image')) {
    return imagesOnly
      ? 'Choose a JPG, PNG, WebP or GIF image.'
      : 'Choose a JPG, PNG, WebP or GIF image, or an MP4, WebM or MOV video.'
  }
  if (file.size === 0) return 'That file is empty.'
  if (file.size > LIMITS.mediaBytes) return 'That file is bigger than 10MB. Choose a smaller one.'
}

function compact<Field extends string>(errors: Record<Field, string | undefined>): Errors<Field> {
  return Object.fromEntries(
    Object.entries(errors).filter(([, message]) => message !== undefined),
  ) as Errors<Field>
}
