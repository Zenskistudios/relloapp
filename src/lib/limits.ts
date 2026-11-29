export const LIMITS = {
  displayName: { min: 2, max: 50 },
  username: { min: 3, max: 20 },
  email: { max: 254 },
  password: { min: 8, max: 128 },
  headline: { max: 100 },
  postBody: { max: 1000 },
  comment: { max: 500 },
  bio: { max: 160 },
  storyText: { max: 200 },
  reportDetails: { max: 500 },
  altText: { max: 200 },
  mediaBytes: 10 * 1024 * 1024,
} as const

export const STORY_LIFETIME_MS = 24 * 60 * 60 * 1000

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const
export const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'] as const
export const MEDIA_ACCEPT = [...IMAGE_TYPES, ...VIDEO_TYPES].join(',')
export const IMAGE_ACCEPT = IMAGE_TYPES.join(',')
