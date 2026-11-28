import { useAuth } from '../auth/AuthContext.js'
import DeletePost from './DeletePost.jsx'
import ReportPost from './ReportPost.jsx'

// Delete on your own post, Report on everyone else's.
export default function PostActions({ post }) {
  const { loading, user } = useAuth()
  if (loading) return null

  return (
    <div className="post-actions">
      {user && user.id === post.author_id ? (
        <DeletePost post={post} />
      ) : (
        <ReportPost postId={post.id} signedIn={Boolean(user)} />
      )}
    </div>
  )
}
