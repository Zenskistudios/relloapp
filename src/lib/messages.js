// The database refuses some requests with these codes (supabase/safety.sql).
const POST_REFUSALS = {
  RELLO_TOO_FAST: 'You can post 3 times in 10 minutes. Wait a little, then try again.',
  RELLO_DAILY_LIMIT: 'You can post 10 times in 24 hours. Try again later.',
  RELLO_BLOCKED: 'Your account cannot post right now. Email us if you think this is a mistake.',
  RELLO_PHOTO_REFUSED:
    'Your photo was refused. You may have reached the limit of 20 photos in 24 hours. If not, email us.',
}

export function postErrorMessage(err) {
  return POST_REFUSALS[err.message] ?? 'Your post was not sent. Check your connection and try again.'
}

export function reportErrorMessage(err) {
  if (err.code === '23505') return 'You have already reported this post.'
  // Refused by a security rule, or the post went while the form was open.
  if (err.code === '42501' || err.code === '23503') return 'This post can no longer be reported.'
  if (err.message === 'RELLO_REPORT_LIMIT') {
    return 'You have sent 20 reports in 24 hours. Email us about anything urgent.'
  }
  if (err.message === 'RELLO_BLOCKED') {
    return 'Your account cannot send reports right now. You can still email us.'
  }
  return 'Your report was not sent. Check your connection and try again.'
}
