import type { Metadata } from 'next'
import Link from 'next/link'
import { InfoPage } from '@/features/info/InfoPage'
import { IS_SHARED } from '@/lib/backend'
import { OPERATOR_NAME } from '@/lib/operator'

export const metadata: Metadata = { title: 'Terms of service' }

export default function TermsPage() {
  return (
    <InfoPage title="Terms of service" dated>
      <p>
        These are the rules for using RELLO, a public community information app run by{' '}
        {OPERATOR_NAME}. By using RELLO you agree to them. If you do not agree, please do not use it.
      </p>
      {!IS_SHARED && (
        <>
          <h2>This is a preview</h2>
          <p>
            What you add is saved only in your browser and may be lost. Sample people and posts are
            made up and are not news.
          </p>
        </>
      )}
      <h2>Posts are not verified</h2>
      <p>
        Members of the community write posts. They are not checked before they appear and are not
        official information. A post may be wrong, incomplete or out of date. Check with a reliable
        source before you act on it.
      </p>
      <h2>Emergencies</h2>
      <p>
        RELLO is not an emergency service, and posting does not alert the police, fire service,
        medical teams or any government body. In an emergency, call <a href="tel:112">112</a>. In
        Lagos you can also call <a href="tel:767">767</a>.
      </p>
      <h2>Your account</h2>
      <ul>
        <li>You must be 18 or older.</li>
        <li>Do not pretend to be someone else.</li>
        <li>You are responsible for what is posted from your account.</li>
      </ul>
      <h2>What you must not post</h2>
      <ul>
        <li>Information you know is false or misleading.</li>
        <li>Accusations that name or picture a person as a criminal or wrongdoer.</li>
        <li>Other people’s private information, such as home addresses, phone or ID numbers.</li>
        <li>Threats, harassment, hate speech, or calls for violence or mob action.</li>
        <li>Sexual content, and anything that sexualises or endangers a child.</li>
        <li>Graphic pictures of injured or dead people.</li>
        <li>Scams, advertising or repeated posts.</li>
        <li>Words or pictures you have no right to use.</li>
        <li>Anything else that breaks Nigerian law.</li>
      </ul>
      <p>
        Take care with photos. Think about whether the people in them can be identified, and never
        put yourself in danger to get a picture.
      </p>
      <h2>Your posts belong to you</h2>
      <p>You keep ownership of what you post.</p>
      {IS_SHARED && (
        <>
          <p>
            You give us permission, free of charge, to store, resize, display and share it as part of
            running RELLO. This permission ends when it is deleted, although we cannot recall copies
            other people have already saved or shared.
          </p>
          <h2>Reporting and removal</h2>
          <p>
            Use Report on any post or story that breaks these rules, or{' '}
            <Link href="/contact">contact us</Link>. We may hide or delete any content, and suspend
            or close any account, that breaks these rules or the law, or puts people at risk. There
            are limits on how often you can post, comment, report and upload.
          </p>
        </>
      )}
      <h2>The service</h2>
      <p>
        RELLO is free and is provided as it is. It may change, stop for a while or contain faults. As
        far as the law allows, we are not responsible for loss that comes from relying on a post or
        from RELLO being unavailable. Nothing in these terms takes away rights that Nigerian law does
        not allow us to remove.
      </p>
      <h2>Law and changes</h2>
      <p>
        The laws of the Federal Republic of Nigeria apply to these terms. When we change them, we
        will update the date at the top. How information is handled is explained in the{' '}
        <Link href="/privacy">Privacy policy</Link>.
      </p>
    </InfoPage>
  )
}
