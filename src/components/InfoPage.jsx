import { useEffect } from 'react'
import { Link } from 'react-router'
import InfoLinks from './InfoLinks.jsx'
import Logo from './Logo.jsx'

// The layout shared by the Privacy, Terms and Contact pages.
export default function InfoPage({ title, updated, children }) {
  useEffect(() => {
    const before = document.title
    document.title = `${title} — RELLO`
    return () => {
      document.title = before
    }
  }, [title])

  return (
    <div className="info-page">
      <header className="info-header">
        <Link to="/" aria-label="RELLO home page">
          <Logo />
        </Link>
        <Link className="info-board-link" to="/home">
          Go to the board
        </Link>
      </header>
      <main className="info-body">
        <h1>{title}</h1>
        {updated && <p className="info-updated">Last updated {updated}</p>}
        {children}
      </main>
      <div className="info-footer">
        <InfoLinks />
        <small>© 2026 RELLO</small>
      </div>
    </div>
  )
}
