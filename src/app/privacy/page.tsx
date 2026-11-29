import type { Metadata } from 'next'
import { InfoPage } from '@/features/info/InfoPage'
import { CONTACT_EMAIL, OPERATOR_NAME, mailLink } from '@/lib/operator'

export const metadata: Metadata = { title: 'Privacy policy' }

export default function PrivacyPage() {
  return (
    <InfoPage title="Privacy policy" dated>
      <p>
        RELLO is run by {OPERATOR_NAME}. This policy describes this <strong>preview</strong> of
        RELLO, which does not yet have a server for your information.
      </p>
      <h2>What stays in your browser</h2>
      <p>
        Accounts, profile details, posts, comments, stories, likes, reposts, bookmarks, reports,
        settings and the photos or videos you add are saved only in this browser, on this device.
        They are not sent to us, and other people cannot see them.
      </p>
      <p>
        Your password is saved as a salted hash, not as readable text. This is not the protection a
        real sign-in system gives, so do not use a password you use anywhere else. Anyone who can use
        this browser may be able to read what is saved in it.
      </p>
      <h2>What others receive</h2>
      <ul>
        <li>
          The sample photo is loaded from Unsplash (images.unsplash.com). Like any website that sends
          you a picture, it receives your internet address and browser details.
        </li>
        <li>
          The company that hosts this website receives the usual technical records of visits, such as
          internet addresses and the pages requested.
        </li>
        <li>If you email us, we receive your address and what you write.</li>
      </ul>
      <p>RELLO adds no advertising and no analytics tracking in this preview.</p>
      <h2>Removing your information</h2>
      <p>
        Delete posts, comments and stories where they appear. Delete your account in Settings, then
        Privacy settings. “Reset this preview” in Settings erases everything RELLO saved, and so does
        clearing this site’s data in your browser.
      </p>
      <h2>Your rights</h2>
      <p>
        The Nigeria Data Protection Act 2023 gives you rights over personal information that we hold,
        including to see it, correct it and have it deleted, and to complain to the Nigeria Data
        Protection Commission. To ask us about information we hold, such as an email you sent, write
        to <a href={mailLink('Privacy request')}>{CONTACT_EMAIL}</a>.
      </p>
      <h2>Changes</h2>
      <p>
        Before RELLO starts saving information on a server, this policy will be replaced with one
        that says what is collected, where it is kept and for how long.
      </p>
    </InfoPage>
  )
}
