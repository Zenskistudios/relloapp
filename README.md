# RELLO

Your community. Your voice. Your information.

RELLO is a public community noticeboard for Nigeria. People share safety, traffic,
power, water and weather updates, and notices from their area.

## Two ways it runs

The settings it is built with decide which one you get.

| Settings                               | What happens                                                            |
| -------------------------------------- | ----------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_*` filled in     | **Connected.** Accounts, posts, stories and files live in Supabase and are shared between people. |
| Both left empty                        | **Local preview.** Everything stays in the visitor's browser, with sample data. The app says so on screen. |

`.env.production` holds the connected settings, so `npm run build` makes the
connected app. `npm run dev` reads no settings file of its own, so it runs the local
preview unless you add `.env.local`.

| Setting                                | Meaning                                                      |
| -------------------------------------- | ------------------------------------------------------------ |
| `NEXT_PUBLIC_SUPABASE_URL`             | The project address                                          |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The publishable key. **Never** a secret or service_role key. |
| `NEXT_PUBLIC_RELLO_EMAIL_SIGNIN`       | `on` to offer email and password accounts. Default off.      |

## Run it

Needs Node 22.12 or newer.

```bash
npm ci
npm run dev        # http://localhost:3000
```

| Command                  | What it does                                                    |
| ------------------------ | --------------------------------------------------------------- |
| `npm run check`          | Lint, type check, unit tests and production build               |
| `npm run test:e2e`       | Browser tests of the local preview (phone and desktop)          |
| `npm run test:connected` | Browser tests of the connected app against a database stand-in  |
| `npm run build`          | Production build, written to `dist/`                            |
| `npm start`              | Serve `dist/` the way Cloudflare does, at localhost:3000        |

Browser tests use Playwright's Chromium. If it is not installed on your machine,
run `npx playwright install chromium` once.

Neither test command touches the live database. `test:connected` needs a Postgres
server (15 or newer) that it may create and drop a database on. Point it there with
`PGHOST`, `PGPORT`, `PGUSER` and `PGPASSWORD`. It runs the SQL in `supabase/` for
real; sign-in and file storage are imitated (`e2e/connected/server.mjs`), so it does
not replace a check on the hosted service.

## What works

- Sign in with Google (and with email, when switched on). Sign out and delete account.
- Posts: write, add a photo or video, preview, publish, edit and delete.
- Home feed (newest first), category filters, and search for posts, people and places.
- Like, bookmark, repost, comment and report.
- Stories that expire after 24 hours, with pause, next, previous and sound controls.
- Public profiles, profile editing with profile and cover photos.
- Settings for location, privacy and notifications.
- Phone and desktop layouts, installable as an app, with an offline page.

Not built: push or email alerts, and a moderator screen. The owner reviews reports
in the Supabase dashboard: see [`supabase/MODERATION.md`](supabase/MODERATION.md).

## The database

Run these once each, in this order, in the Supabase SQL editor:

1. `supabase/schema.sql`
2. `supabase/photos.sql`
3. `supabase/upgrade.sql`

An existing RELLO project that already has the first two only needs the third.
`upgrade.sql` runs as a single transaction, only adds to what is there, and keeps
the earlier version of RELLO working. Do not run the older `safety.sql` as well:
its rules are included.

Every rule is enforced in the database (row level security, column permissions,
constraints and storage policies). The checks in the app are only there to give
quick, clear messages.

### Settings in the Supabase dashboard

- **Authentication → URL Configuration:** allow `https://YOUR-SITE/auth/callback`
  and `https://YOUR-SITE/reset-password`.
- **Authentication → Providers:** Google on.
- **Before switching email accounts on:** set up an email-sending (SMTP) service.
  Supabase's built-in sender only emails members of your own organisation. Then turn
  on the Email provider and set `NEXT_PUBLIC_RELLO_EMAIL_SIGNIN=on`.

## How the code is organised

```
src/
  app/          routes (Next.js App Router)
  components/   shared interface pieces and page layout
  features/     one folder per area: auth, posts, stories, profile, settings, …
  data/         types, the repository interface, and its two implementations
    local/      the browser preview
    supabase/   the connected app
  lib/          validation, limits, categories, dates
supabase/       database scripts and the moderation guide
tests/          unit tests
e2e/            browser tests (connected/ needs Postgres)
```

Screens never talk to storage or the server. They call the `RelloRepository`
interface in `src/data/repository.ts` through the hooks in `src/data/hooks.ts`.
Lint stops screens from importing either implementation.

Photos are redrawn on the person's own device before upload, which removes hidden
details such as where they were taken. The same details are blanked in MP4 and MOV
videos. GIF and WebM files are uploaded unchanged.

## Hosting

`npm run build` turns the whole app into plain files in `dist/`. No server runs: the
browser talks to Supabase directly, and the database rules decide what is allowed.

- **Cloudflare** publishes `dist/` using `wrangler.jsonc`. A push to `main` builds and
  releases the site. Response headers are in `public/_headers`.
- Any other host of static files needs `npm run build` as its build command, `dist` as
  its output folder, and `404.html` as the page for unknown addresses.

Because there is no server, what a page is about goes after the `?`, as in
`/post?id=…` and `/u?name=…`. Links from the earlier version (`/post/…`,
`/profile/…`, `/login`) are forwarded by the "page not found" screen
(`oldAddress` in `src/lib/navigation.ts`).

## Credits

Lagos street photo by
[Ayoola Salako](https://unsplash.com/photos/vehicles-on-road-during-daytime-fjefNIs0230)
on Unsplash.
