/** Who runs RELLO. Shown on the policy and contact screens. */
export const OPERATOR_NAME = 'Jedidiah Jegede Olomola'
export const CONTACT_EMAIL = 'jegedejedidiah@gmail.com'
export const POLICIES_UPDATED = '29 November 2026'

export const mailLink = (subject: string, body = '') =>
  `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}${
    body ? `&body=${encodeURIComponent(body)}` : ''
  }`
