import type { Metadata } from 'next'
import Link from 'next/link'
import { InfoPage } from '@/features/info/InfoPage'
import { ANALYTICS_TOKEN, EMAIL_SIGN_IN, IS_SHARED } from '@/lib/backend'
import { CONTACT_EMAIL, OPERATOR_NAME, mailLink } from '@/lib/operator'

export const metadata: Metadata = { title: 'Privacy policy' }

function PreviewPolicy() {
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

/** Every statement here has to match what the app and its database really do. */
function ServicePolicy() {
  return (
    <InfoPage title="Privacy policy" dated>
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
          your profile: your name, username, joining date and anything you add to it, such as a
          photo, cover picture, a few words about you or your area;
        </li>
        <li>
          your posts, comments and stories: the words, photos or videos, topic, the place you chose
          and the time;
        </li>
        <li>
          your likes, and the posts you repost. You can turn off showing reposts on your profile.
        </li>
      </ul>
      <p>
        Your bookmarks, settings, which stories you have watched and the reports you make are not
        public. Do not put anything in a post that you would not want the public to see, including
        where you live or other people’s private details.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>When you sign in with Google:</strong> your name, email address, Google account ID
          and the web address of your Google profile picture. Your email address is not shown on
          RELLO. We never receive your Google password.
        </li>
        {EMAIL_SIGN_IN && (
          <li>
            <strong>When you sign up with email:</strong> your name, username, email address and a
            scrambled form of your password that cannot be read.
          </li>
        )}
        <li>
          <strong>What you add and do:</strong> the things listed above, your bookmarks, settings,
          watched stories and reports. A report keeps a copy of the words you reported.
        </li>
        <li>
          <strong>Photos and videos:</strong> before a JPG, PNG or WebP photo is uploaded, your
          device makes a fresh copy of it without the hidden details a camera saves, including GPS
          location. Hidden details are also blanked from MP4 and MOV videos. GIF and WebM files are
          uploaded as they are. Anything you can see or hear in a file stays in it.
        </li>
        <li>
          <strong>Technical records:</strong> our service providers record details such as your IP
          address, the type of browser you use and the time of a request. This includes a record of
          your sign-ins.
        </li>
        <li>
          <strong>Messages you send us:</strong> your email address and what you write.
        </li>
      </ul>
      <p>
        RELLO asks your phone for its location only when you tap “Use my location”. Your phone&apos;s
        position is used on your device to pick the nearest area name from our list, then dropped.
        The exact position is never sent to us or saved. Only the area name is saved, and only if you
        post it or set it as your default.
      </p>
      <p>
        If you switch on “Keep my area up to date” in Settings, RELLO checks your phone&apos;s
        location each time you open the app and keeps only the state name on your device (and, if
        you use phone alerts, the state for your alerts). It is off unless you turn it on.
      </p>
      <p>
        If you turn on phone alerts, we save an alert address your browser creates for this phone,
        and the state you chose, so we can notify you about new posts there. Alerts are delivered
        through your browser&apos;s own push service (for example Google or Apple). You can turn them
        off any time in Settings, which deletes the saved address.
      </p>

      <h2>Why we use it</h2>
      <ul>
        <li>
          To create your account, keep you signed in and publish what you share. This is needed to
          provide the service you ask for.
        </li>
        <li>
          To keep RELLO safe, deal with abuse and fix faults, and to answer your messages. We have a
          legitimate interest in doing this.
        </li>
        <li>To meet our legal duties, such as answering a lawful order.</li>
      </ul>
      <p>
        We do not sell your information. RELLO shows no ads, and we have not added any advertising or
        analytics trackers.
      </p>

      <h2>Services we rely on</h2>
      <ul>
        <li>
          <strong>Supabase</strong> runs our database, sign-in and file storage. Our data there is
          kept on servers in Ireland.
        </li>
        <li>The companies that host this website deliver it to your device.</li>
        {ANALYTICS_TOKEN && (
          <li>
            <strong>Cloudflare Web Analytics</strong> counts visits to our pages. It sets no cookies
            and does not follow you between websites.
          </li>
        )}
        <li>
          <strong>radio-browser.info</strong> supplies the list of radio stations. When you open the
          Radio page, it receives your IP address. A station you play streams from that
          station&apos;s own servers, which also receive your IP address.
        </li>
        <li>
          <strong>Product Hunt</strong> supplies the badge on our front page, so it receives your IP
          address when that picture loads.
        </li>
        <li>
          <strong>Google</strong> signs you in.
        </li>
        <li>
          <strong>Unsplash</strong> supplies the photograph on our front page, so it receives your IP
          address when that picture loads.
        </li>
      </ul>
      <p>We may also share information when the law requires it, for example under a court order.</p>

      <h2>Information leaving Nigeria</h2>
      <p>
        The services above store or process information outside Nigeria. Our database is in Ireland,
        where European Union data protection law applies. These transfers are needed to provide RELLO
        to you.
      </p>

      <h2>What is saved on your device</h2>
      <p>
        Your browser keeps your sign-in details so that you stay signed in, remembers which page to
        return you to after signing in, and remembers notices you have closed. Signing out removes
        your sign-in details from that device. We set no advertising cookies.
      </p>

      <h2>How long we keep it</h2>
      <ul>
        <li>
          Your account and what you share stay until you delete them, or until we remove them under
          our <Link href="/terms">Terms</Link>.
        </li>
        <li>
          A story stops being shown after 24 hours. It is removed when you next add a story or delete
          your account. A reported story may be kept while we look at the report.
        </li>
        <li>
          Something we hide stops appearing on RELLO, but we may keep a record of it. A photo or
          video is a separate file with its own web address, which can still open until the file is
          deleted, and temporary copies can last a while after that.
        </li>
        <li>
          If something that was reported or hidden is then deleted, including by deleting an account,
          we keep a private copy of its words, the writer’s username and the reports for about 12
          months, so that complaints can still be dealt with.
        </li>
        <li>Technical records are kept for the periods set by our service providers.</li>
        <li>
          We may keep something longer if the law requires it, or to handle a complaint or legal
          claim.
        </li>
      </ul>

      <h2>Your choices and rights</h2>
      <p>
        You can delete your posts, comments and stories where they appear, change your profile in
        Settings, and delete your whole account under Settings, then Privacy settings. If your
        account has been blocked, email us to have it removed.
      </p>
      <p>
        You can also ask us to tell you what we hold about you and give you a copy, correct it, delete
        it, or limit how we use it. Email <a href={mailLink('My information')}>{CONTACT_EMAIL}</a>{' '}
        from the address you sign in with. We may ask for more detail to confirm it is you. We aim to
        reply within 30 days. Copies that other people have already saved or shared are outside our
        control.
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
        post exposes a child, please <Link href="/contact">tell us</Link> and we will remove it.
      </p>

      <h2>Security</h2>
      <p>
        Connections to RELLO are encrypted, and our database is set up so that one member cannot post
        or change things as another. No online service is completely secure. If a breach puts you at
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

export default function PrivacyPage() {
  return IS_SHARED ? <ServicePolicy /> : <PreviewPolicy />
}
