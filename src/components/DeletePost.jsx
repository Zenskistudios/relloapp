import { useState } from 'react'
import { useNavigate } from 'react-router'
import { forgetPost } from '../lib/listMemory.js'
import { deletePost } from '../lib/posts.js'

export default function DeletePost({ post }) {
  const navigate = useNavigate()
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function remove() {
    setBusy(true)
    setError('')
    try {
      const result = await deletePost(post)
      forgetPost(post.id)
      const notice =
        result === 'deleted' ? 'Your post was deleted.' : 'That post is no longer on the board.'
      navigate('/home', { replace: true, state: { notice } })
    } catch (err) {
      console.error('Could not delete the post:', err.message)
      setError('Your post was not deleted. Check your connection and try again.')
      setBusy(false)
    }
  }

  if (!asking) {
    return (
      <button className="text-action danger" type="button" onClick={() => setAsking(true)}>
        Delete post
      </button>
    )
  }

  return (
    <div className="action-panel">
      <h2>Delete this post?</h2>
      <p>This cannot be undone.</p>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="action-buttons">
        <button className="primary small danger" type="button" disabled={busy} onClick={remove}>
          {busy ? 'Deleting…' : 'Delete'}
        </button>
        <button
          className="secondary small"
          type="button"
          disabled={busy}
          onClick={() => {
            setAsking(false)
            setError('')
          }}
        >
          Keep it
        </button>
      </div>
    </div>
  )
}
