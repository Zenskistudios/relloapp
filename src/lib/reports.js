import { supabase } from './supabase.js'

export const REPORT_REASONS = [
  'False or misleading',
  'Accuses or exposes someone',
  'Threats, hate or violence',
  'Sexual content or a child at risk',
  'Graphic picture',
  'Scam or spam',
  'Something else',
]

export const MAX_DETAIL = 200

// The database fills in who sent it. Reports cannot be read back from the app.
export async function reportPost(postId, reason, detail) {
  const more = detail.trim()
  const { error } = await supabase
    .from('reports')
    .insert({ post_id: postId, reason: more ? `${reason}: ${more}` : reason })
  if (error) throw error
}
