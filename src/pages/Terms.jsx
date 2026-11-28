import { Link } from 'react-router'
import InfoPage from '../components/InfoPage.jsx'
import { CONTACT_EMAIL, OPERATOR_NAME, POLICIES_UPDATED, mailLink } from '../lib/operator.js'

export default function Terms() {
  return (
    <InfoPage title="Terms" updated={POLICIES_UPDATED}>
      <p>
        These terms are the rules for using RELLO, a public community noticeboard run by{' '}
        {OPERATOR_NAME}. By using RELLO you agree to them. If you do not agree, please do not use
        it.
      </p>

      <h2>Posts are not verified</h2>
      <p>
        Members of the community write the posts on RELLO. We do not check them before they appear,
        and they are not official information. A post may be wrong, incomplete or out of date.
        Check with a reliable source before you act on it.
      </p>

      <h2>Emergencies</h2>
      <p>
        RELLO is not an emergency service, and posting here does not alert the police, fire service,
        medical teams or any government body. In an emergency, call <a href="tel:112">112</a>. In
        Lagos you can also call <a href="tel:767">767</a>.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>You must be 18 or older.</li>
        <li>You sign in with your own Google account. Do not pretend to be someone else.</li>
        <li>You are responsible for what is posted from your account.</li>
      </ul>

      <h2>What you must not post</h2>
      <ul>
        <li>Information you know is false or misleading.</li>
        <li>Accusations that name or picture a person as a criminal or wrongdoer.</li>
        <li>
          Other people’s private information, such as home addresses, phone numbers or ID numbers.
        </li>
        <li>Threats, harassment, hate speech, or calls for violence or mob action.</li>
        <li>Sexual content, and anything that sexualises or endangers a child.</li>
        <li>Graphic pictures of injured or dead people.</li>
        <li>Scams, advertising or repeated posts.</li>
        <li>Words or photos you have no right to use.</li>
        <li>Anything else that breaks Nigerian law.</li>
      </ul>
      <p>
        Take care with photos. Think about whether the people in them can be identified, and never
        put yourself in danger to get a picture.
      </p>

      <h2>Limits</h2>
      <p>
        To keep out spam, one account can post 3 times in 10 minutes and 10 times in 24 hours, and
        send 20 reports in 24 hours. Photo uploads are limited too. We may change these limits.
      </p>

      <h2>Your posts belong to you</h2>
      <p>
        You keep ownership of what you post. You give us permission, free of charge, to store,
        resize, display and share it as part of running RELLO. This permission ends when the post is
        deleted, although we cannot recall copies other people have already saved or shared.
      </p>

      <h2>Reporting and removal</h2>
      <p>
        If a post breaks these rules, open it and choose Report post, or{' '}
        <Link to="/contact">email us</Link>. Do not send false reports. We may hide or delete any
        post, and block, suspend or close any account, that breaks these rules or the law, or puts
        people at risk.
      </p>
      <p>
        You can delete your own post: open it and choose Delete post. To delete your account, email{' '}
        <a href={mailLink('Delete my account')}>{CONTACT_EMAIL}</a> from the address you sign in
        with.
      </p>

      <h2>The service</h2>
      <p>
        RELLO is free to use and is provided as it is. It may change, stop for a while or contain
        faults. As far as the law allows, we are not responsible for loss that comes from relying on
        a post or from RELLO being unavailable. Nothing in these terms takes away rights that
        Nigerian law does not allow us to remove.
      </p>

      <h2>Law and changes</h2>
      <p>
        The laws of the Federal Republic of Nigeria apply to these terms. When we change them, we
        will update the date at the top and point out important changes on RELLO. Using RELLO after
        a change means you accept the new terms.
      </p>
      <p>
        How we handle your information is explained on the <Link to="/privacy">Privacy</Link> page.
      </p>
    </InfoPage>
  )
}
