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
        Open the post and choose Report post. If you are not signed in, or it is urgent, use the
        share button to copy the post’s link and email it to us with a short note about what is
        wrong.
      </p>
      <p>
        <a className="info-action" href={mailLink('Report a post')}>
          Email a report
        </a>
      </p>

      <h2>Delete a post or your account</h2>
      <p>
        To delete your own post, open it and choose Delete post. To delete your account, email us
        from the address you sign in with.
      </p>
      <p>
        <a className="info-action" href={mailLink('Delete my account')}>
          Ask to delete your account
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
