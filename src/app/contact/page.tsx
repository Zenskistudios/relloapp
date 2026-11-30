import type { Metadata } from 'next'
import { InfoPage } from '@/features/info/InfoPage'
import { IS_SHARED } from '@/lib/backend'
import { CONTACT_EMAIL, OPERATOR_NAME, mailLink } from '@/lib/operator'

export const metadata: Metadata = { title: 'Contact' }

export default function ContactPage() {
  return (
    <InfoPage title="Contact">
      <p>
        RELLO is run by {OPERATOR_NAME}. Email <a href={mailLink('RELLO')}>{CONTACT_EMAIL}</a>.
      </p>
      <h2>Report a problem</h2>
      <p>
        <a href={mailLink('RELLO: a problem')}>Email us</a> and say what happened, on which screen,
        and what phone or computer you used.
      </p>
      <h2>Reporting a post</h2>
      {IS_SHARED ? (
        <p>
          Open the post or story and choose Report. For anything urgent, also{' '}
          <a href={mailLink('RELLO: urgent report')}>email us</a> its link.
        </p>
      ) : (
        <p>
          In this preview, posts exist only in your own browser, so reports made inside the app stay
          there too.
        </p>
      )}
      <h2>In an emergency</h2>
      <p>
        Do not wait for a reply from RELLO. Call <a href="tel:112">112</a>. In Lagos you can also
        call <a href="tel:767">767</a>.
      </p>
    </InfoPage>
  )
}
