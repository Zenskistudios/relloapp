/**
 * Builds the app and runs the browser tests.
 *
 *   node e2e/run.mjs             the local preview (no server)
 *   node e2e/run.mjs connected   against the database stand-in (needs Postgres)
 *
 * The server settings are always set here, so a test can never reach the live
 * database named in .env.production.
 */
import { spawnSync } from 'node:child_process'

const [mode, ...rest] = process.argv[2] === 'connected' ? process.argv.slice(2) : ['local', ...process.argv.slice(2)]
const connected = mode === 'connected'

const env = {
  ...process.env,
  NEXT_PUBLIC_SUPABASE_URL: connected ? 'http://127.0.0.1:4410' : '',
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: connected ? 'sb_publishable_stand_in' : '',
  NEXT_PUBLIC_RELLO_EMAIL_SIGNIN: connected ? 'on' : 'off',
}

for (const args of [
  ['next', 'build'],
  ['playwright', 'test', ...(connected ? ['-c', 'playwright.connected.config.ts'] : []), ...rest],
]) {
  const { status } = spawnSync('npx', args, { env, stdio: 'inherit', shell: process.platform === 'win32' })
  if (status !== 0) process.exit(status ?? 1)
}
