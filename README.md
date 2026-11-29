# RELLO

Your community. Your voice. Your information.

RELLO is a public community noticeboard for Nigeria. People share safety, traffic,
power, water and weather updates, and notices from their area.

## What this version is

A working frontend with **no server yet**. Accounts, posts, comments, stories,
photos, videos and settings are saved in the visitor's own browser. Nothing is
shared between people or devices. The app says so on screen, and the sample people
and posts are marked as samples.

It must not be presented to the public as a live community until a backend is
connected.

## Run it

Needs Node 22.12 or newer.

```bash
npm ci
npm run dev        # http://localhost:3000
```

| Command            | What it does                                              |
| ------------------ | --------------------------------------------------------- |
| `npm run check`    | Lint, type check, unit tests and production build         |
| `npm run test:e2e` | Production build, then browser tests (phone and desktop)  |
| `npm run build`    | Production build                                          |
| `npm start`        | Serve the production build                                |

Browser tests use Playwright's Chromium. If it is not installed on your machine,
run `npx playwright install chromium` once.

## What works

- Sign up, sign in, sign out, change password and delete account, with form checks.
- Posts: write, add a photo or video, preview, publish, edit and delete.
- Home feed (newest first), category filters, and search for posts, people and places.
- Like, bookmark, repost, comment and report.
- Stories that expire after 24 hours, with pause, next, previous and sound controls.
- Public profiles, profile editing with profile and cover photos.
- Settings for location, privacy and notifications.
- Phone and desktop layouts, installable as an app, with an offline page.

## What needs the backend

| Feature                  | Today                                                    |
| ------------------------ | -------------------------------------------------------- |
| Sharing between people   | Data stays in one browser                                |
| Google sign-in           | The button explains that it is not available             |
| Password reset by email  | Not available                                            |
| Email address checks     | Format only; no confirmation email                       |
| Reports                  | Saved on the device; nobody receives them                |
| Moderation and blocking  | Not built                                                |
| Push or email alerts     | Not available; notifications show inside the app         |

## How the code is organised

```
src/
  app/         routes (Next.js App Router)
  components/  shared interface pieces and page layout
  features/    one folder per area: auth, posts, stories, profile, settings, …
  data/        types, the repository interface and the browser implementation
  lib/         validation, limits, categories, dates
tests/         unit tests for the data rules
e2e/           browser tests
```

### The data layer

Screens never touch storage. They call the `RelloRepository` interface in
`src/data/repository.ts` through the hooks in `src/data/hooks.ts`. Lint stops
screens from importing `src/data/local/*`.

To connect Supabase:

1. Write `SupabaseRepository implements RelloRepository`.
2. Return it from `createRepository()` in `src/data/index.ts`.
3. Set `info.shared` to `true`.
4. Rewrite the on-screen preview notes, the Privacy policy and the Terms.
5. Remove the demo account and sample data.

Permission checks in the browser version show how the app should behave. They are
**not** security. With a real backend every rule must be enforced by the database
(row level security) and storage policies. Only the Supabase publishable key may
ever appear in frontend code.

The SQL files in `supabase/` were written for the earlier version of RELLO. They
do not match these types and need to be redesigned before use.

## Hosting

This is a Next.js server application. The earlier Vite version was a set of static
files, so the hosting settings for it will not work here. Change the Cloudflare
(or other host) build settings to support Next.js **before** merging this into
`main`.

## Credits

Lagos street photo by
[Ayoola Salako](https://unsplash.com/photos/vehicles-on-road-during-daytime-fjefNIs0230)
on Unsplash.
