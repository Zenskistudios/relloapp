import { Link } from 'react-router'
import InfoPage from '../components/InfoPage.jsx'
import { CONTACT_EMAIL, OPERATOR_NAME, mailLink } from '../lib/operator.js'

export default function Contact() {
  return (
    <InfoPage title="Contact">
      <p>
        RELLO is run by {OPERATOR_NAME}. Email <a href={mailLink()}>{CONTACT_EMAIL}</a>.
      </p>

      <h2>Report a post</h2>
      <p>
        Open the post, use the share button to copy its link, and send us the link with a short note
        about what is wrong.
      </p>
      <p>
        <a className="info-action" href={mailLink('Report a post')}>
          Email a report
        </a>
      </p>

      <h2>Delete a post or your account</h2>
      <p>
        RELLO does not yet have a delete button. Email us from the address you sign in with and tell
        us what to delete.
      </p>
      <p>
        <a className="info-action" href={mailLink('Delete my post or account')}>
          Ask for deletion
        </a>
      </p>

      <h2>Your information</h2>
      <p>
        To see, correct or limit the use of the information we hold about you, email us. The{' '}
        <Link to="/privacy">Privacy</Link> page explains your rights.
      </p>

      <h2>In an emergency</h2>
      <p>
        Do not wait for a reply from RELLO. Call <a href="tel:112">112</a>. In Lagos you can also
        call <a href="tel:767">767</a>.
      </p>
    </InfoPage>
  )
}
