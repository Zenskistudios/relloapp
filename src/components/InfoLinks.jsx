import { Link } from 'react-router'

export default function InfoLinks({ className = 'info-links' }) {
  return (
    <nav className={className} aria-label="About RELLO">
      <Link to="/privacy">Privacy</Link>
      <Link to="/terms">Terms</Link>
      <Link to="/contact">Contact</Link>
    </nav>
  )
}
