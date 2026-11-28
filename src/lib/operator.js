// Who runs RELLO. The Privacy, Terms and Contact pages all read from here.
export const OPERATOR_NAME = 'Jedidiah Jegede Olomola'
export const CONTACT_EMAIL = 'jegedejedidiah@gmail.com'

// Change this whenever the wording of the Privacy or Terms page changes.
export const POLICIES_UPDATED = '28 November 2026'

// A link that opens an email to RELLO with the subject already filled in.
export function mailLink(subject) {
  const link = `mailto:${CONTACT_EMAIL}`
  return subject ? `${link}?subject=${encodeURIComponent(subject)}` : link
}
