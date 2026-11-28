import { Link } from 'react-router'
import InfoPage from '../components/InfoPage.jsx'
import { CONTACT_EMAIL, OPERATOR_NAME, POLICIES_UPDATED, mailLink } from '../lib/operator.js'

// Every statement here has to match what the app really does. When you add a
// feature, a new service or anything that collects information, update this page.
export default function Privacy() {
  return (
    <InfoPage title="Privacy" updated={POLICIES_UPDATED}>
      <p>
        RELLO is a public community noticeboard for people in Nigeria. This page explains what
        information RELLO handles, why, and what you can ask us to do with it.
      </p>

      <h2>Who is responsible</h2>
      <p>
        RELLO is run by {OPERATOR_NAME}, who is the data controller under the Nigeria Data
        Protection Act 2023. For anything about your information, email{' '}
        <a href={mailLink('Privacy')}>{CONTACT_EMAIL}</a>.
      </p>

      <h2>What everyone can see</h2>
      <p>
        RELLO is public. Anyone, signed in or not, can see the following, and may copy it or share
        it:
      </p>
      <ul>
        <li>
          your name, taken from your Google account, your RELLO username (made from that name and
          some random characters) and when you joined;
        </li>
        <li>
          your posts: the words, the photo, the topic, the place you typed and the time you posted.
        </li>
      </ul>
      <p>
        Do not put anything in a post that you would not want the public to see, including where you
        live or other people’s private details.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>When you sign in with Google:</strong> your name, email address, Google account
          ID and the web address of your profile picture. Your email address is not shown on RELLO.
          We never receive your Google password.
        </li>
        <li>
          <strong>What you post:</strong> the details listed above and whether you allowed
          comments. Before a photo is uploaded, your device makes a fresh, smaller copy of it. That
          copy leaves out hidden details a camera saves in the file, including GPS location.
          Anything visible in the picture stays in it.
        </li>
        <li>
          <strong>Technical records:</strong> our service providers record details such as your IP
          address, the type of browser you use and the time of a request. This includes a record of
          your sign-ins.
        </li>
        <li>
          <strong>Reports:</strong> if you report a post, we keep your reason and note that you sent
          it. The person who posted is not shown who reported them.
        </li>
        <li>
          <strong>Safety records:</strong> the times you posted, to enforce posting limits, and, if
          we block an account, a note of why.
        </li>
        <li>
          <strong>Messages you send us:</strong> your email address and what you write.
        </li>
      </ul>
      <p>RELLO does not ask your device for your location.</p>

      <h2>Why we use it</h2>
      <ul>
        <li>
          To create your account, keep you signed in and publish your posts. This is needed to
          provide the service you ask for.
        </li>
        <li>
          To keep RELLO safe, deal with abuse and fix faults, and to answer your messages. We have
          a legitimate interest in doing this.
        </li>
        <li>To meet our legal duties, such as answering a lawful order.</li>
      </ul>
      <p>
        We do not sell your information. RELLO shows no ads, and we have not added any advertising
        or analytics trackers.
      </p>

      <h2>Services we rely on</h2>
      <ul>
        <li>
          <strong>Supabase</strong> runs our database, sign-in and photo storage. Our data there is
          kept on servers in Ireland.
        </li>
        <li>
          <strong>Cloudflare</strong> and <strong>Pxxl</strong> deliver the website to your device.
        </li>
        <li>
          <strong>Google</strong> signs you in. The fonts on RELLO also load from Google, so Google
          receives your IP address when a page loads them.
        </li>
        <li>
          <strong>Unsplash</strong> supplies the photograph on our front page, so it receives your
          IP address when that picture loads.
        </li>
      </ul>
      <p>
        We may also share information when the law requires it, for example under a court order.
      </p>

      <h2>Information leaving Nigeria</h2>
      <p>
        The services above store or process information outside Nigeria. Our database is in
        Ireland, where European Union data protection law applies. These transfers are needed to
        provide RELLO to you.
      </p>

      <h2>What is saved on your device</h2>
      <p>
        Your browser keeps your sign-in details so that you stay signed in, and briefly remembers
        which page to return you to after signing in. RELLO needs both to work. Signing out removes
        your sign-in details from that device. We set no advertising cookies.
      </p>

      <h2>How long we keep it</h2>
      <ul>
        <li>
          Your account and posts stay until you delete them or ask us to, or until we remove them
          under our <Link to="/terms">Terms</Link>.
        </li>
        <li>
          Deleting your post removes the post, its photo and any reports about it. Temporary copies
          of a photo may remain in caches for a while.
        </li>
        <li>
          A post we hide stops appearing on RELLO, but we may keep a record of it. A photo is
          stored as a separate file with its own web address, which can still open until the file is
          deleted. When you ask us to delete a post, we delete its photo too.
        </li>
        <li>
          The record of when you posted is only needed for a day, and old entries are cleared as new
          posts come in. A note about a blocked account is kept while the account exists.
        </li>
        <li>Technical records are kept for the periods set by our service providers.</li>
        <li>
          We may keep something longer if the law requires it, or to handle a complaint or legal
          claim.
        </li>
      </ul>

      <h2>Your choices and rights</h2>
      <p>You can ask us to:</p>
      <ul>
        <li>tell you what we hold about you and give you a copy;</li>
        <li>correct something, including the name on your profile;</li>
        <li>delete a post, a photo or your whole account;</li>
        <li>limit how we use your information, or stop using it.</li>
      </ul>
      <p>
        You can delete your own post yourself: open it and choose Delete post. For anything else,
        including deleting your account, email{' '}
        <a href={mailLink('My information')}>{CONTACT_EMAIL}</a> from the address you sign in with.
        We may ask for more detail to confirm it is you. We aim to reply within 30 days. Where we
        rely on your consent, you can withdraw it at any time. Copies that other people have already
        saved or shared are outside our control.
      </p>
      <p>
        If you are unhappy with how we handle your information, you can complain to the{' '}
        <a href="https://ndpc.gov.ng" target="_blank" rel="noreferrer">
          Nigeria Data Protection Commission
        </a>
        .
      </p>

      <h2>Children</h2>
      <p>
        You must be 18 or older to have a RELLO account. If you believe a child has signed up, or a
        post exposes a child, please <Link to="/contact">tell us</Link> and we will remove it.
      </p>

      <h2>Security</h2>
      <p>
        Connections to RELLO are encrypted, and our database is set up so that one member cannot
        post or edit as another. No online service is completely secure. If a breach puts you at
        risk, we will tell you as the law requires.
      </p>

      <h2>Changes to this page</h2>
      <p>
        When this page changes, we will update the date at the top. We will point out important
        changes on RELLO.
      </p>
    </InfoPage>
  )
}
