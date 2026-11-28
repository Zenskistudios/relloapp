import { useState } from 'react'
import { Link } from 'react-router'
import { reportErrorMessage } from '../lib/messages.js'
import { mailLink } from '../lib/operator.js'
import { MAX_DETAIL, REPORT_REASONS, reportPost } from '../lib/reports.js'

export default function ReportPost({ postId, signedIn }) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [detail, setDetail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  async function send(event) {
    event.preventDefault()
    if (!reason) {
      setError('Choose what is wrong first.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await reportPost(postId, reason, detail)
      setSent(true)
    } catch (err) {
      console.error('Could not send the report:', err.message)
      setError(reportErrorMessage(err))
      setBusy(false)
    }
  }

  function close() {
    setOpen(false)
    setError('')
  }

  if (sent) {
    return (
      <p className="action-done" role="status">
        Thank you. Your report was sent.
      </p>
    )
  }

  if (!open) {
    return (
      <button className="text-action" type="button" onClick={() => setOpen(true)}>
        Report post
      </button>
    )
  }

  if (!signedIn) {
    const link = new URL(`/post/${postId}`, window.location.origin).href
    return (
      <div className="action-panel">
        <h2>Report this post</h2>
        <p>
          <Link to="/login" state={{ from: `/post/${postId}` }}>
            Sign in to report it
          </Link>
          , or <a href={mailLink('Report a post', `Post: ${link}\n\nWhat is wrong: `)}>email us</a>.
        </p>
        <div className="action-buttons">
          <button className="secondary small" type="button" onClick={close}>
            Cancel
          </button>
        </div>
      </div>
    )
  }

  return (
    <form className="action-panel" onSubmit={send}>
      <fieldset disabled={busy}>
        <legend>What is wrong with this post?</legend>
        {REPORT_REASONS.map((item) => (
          <label key={item}>
            <input
              type="radio"
              name="reason"
              value={item}
              checked={reason === item}
              onChange={() => {
                setReason(item)
                setError('')
              }}
            />
            {item}
          </label>
        ))}
      </fieldset>
      <label className="action-detail">
        <span>More detail (optional)</span>
        <textarea
          maxLength={MAX_DETAIL}
          value={detail}
          disabled={busy}
          onChange={(e) => setDetail(e.target.value)}
        />
      </label>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="action-buttons">
        <button className="primary small" type="submit" disabled={busy}>
          {busy ? 'Sending…' : 'Send report'}
        </button>
        <button className="secondary small" type="button" disabled={busy} onClick={close}>
          Cancel
        </button>
      </div>
    </form>
  )
}
