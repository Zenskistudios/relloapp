import type { ReportReason } from '@/data/types'

export const REASON_LABELS: Record<ReportReason, string> = {
  'false-information': 'False or misleading information',
  'harm-or-danger': 'Could put someone in danger',
  'hate-or-harassment': 'Hate or harassment',
  'private-information': 'Shares private information',
  'spam-or-scam': 'Spam or scam',
  other: 'Something else',
}
