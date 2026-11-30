/**
 * A small stand-in for a Supabase project, for browser tests only.
 *
 * The database part is real: the SQL in supabase/ runs in a local Postgres, each
 * request with the same role and signed-in id that Supabase would set, so the
 * rules being tested are the real ones. Sign-in and file storage are imitations
 * that answer the way supabase-js expects. This proves the app and the database
 * agree; it does not prove how the hosted service itself behaves.
 *
 * Needs Postgres 15 or newer. Point it at one with PGHOST, PGPORT, PGUSER and
 * PGPASSWORD. It creates and drops its own database, "rello_standin".
 */
import { randomBytes, randomUUID, createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import pg from 'pg'

const PORT = Number(process.env.STANDIN_PORT ?? 4410)
const DATABASE = 'rello_standin'
const SCRIPTS = [
  './stand-in.sql',
  '../../supabase/schema.sql',
  '../../supabase/photos.sql',
  '../../supabase/upgrade.sql',
]

let pool
let accounts // id -> account
let refreshTokens // token -> account id
let codes // one-time code -> { accountId, challenge }
let files // "bucket/path" -> { type, bytes }
let mail // email -> link

async function admin(work) {
  const client = new pg.Client({ database: 'postgres' })
  await client.connect()
  try {
    return await work(client)
  } finally {
    await client.end()
  }
}

async function reset() {
  await pool?.end()
  await admin(async (client) => {
    await client.query(`drop database if exists ${DATABASE} with (force)`)
    await client.query(`create database ${DATABASE}`)
  })
  pool = new pg.Pool({ database: DATABASE, max: 8 })
  // Dropping the database cuts any connection still closing; that is expected.
  pool.on('connect', (client) => client.on('error', () => {}))
  pool.on('error', () => {})
  for (const script of SCRIPTS) {
    await pool.query(await readFile(new URL(script, import.meta.url), 'utf8'))
  }
  accounts = new Map()
  refreshTokens = new Map()
  codes = new Map()
  files = new Map()
  mail = new Map()
}

/* ---------------------------------------------------------------- sign-in */

const base64url = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')

// Not signed: only this server ever reads them.
const tokenFor = (account) =>
  [
    base64url({ alg: 'HS256', typ: 'JWT' }),
    base64url({
      sub: account.id,
      email: account.email,
      role: 'authenticated',
      session_id: randomUUID(),
      exp: Math.floor(Date.now() / 1000) + 3600,
    }),
    'stand-in',
  ].join('.')

function claimsOf(request) {
  const token = (request.headers.get('authorization') ?? '').replace(/^Bearer /, '')
  const parts = token.split('.')
  if (parts.length !== 3) return null
  return JSON.parse(Buffer.from(parts[1], 'base64url').toString())
}

const userOf = (account) => ({
  id: account.id,
  aud: 'authenticated',
  role: 'authenticated',
  email: account.email,
  app_metadata: { provider: account.providers[0], providers: account.providers },
  user_metadata: account.metadata,
  identities: account.providers.map((provider) => ({ provider, id: account.id, user_id: account.id })),
  created_at: account.createdAt,
})

function sessionFor(account) {
  const refresh = randomBytes(16).toString('hex')
  refreshTokens.set(refresh, account.id)
  return {
    access_token: tokenFor(account),
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    refresh_token: refresh,
    user: userOf(account),
  }
}

async function createAccount({ email, password = null, provider, metadata }) {
  const account = {
    id: randomUUID(),
    email,
    password,
    providers: [provider],
    metadata,
    createdAt: new Date().toISOString(),
  }
  await pool.query('insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)', [
    account.id,
    email,
    metadata,
  ])
  accounts.set(account.id, account)
  return account
}

const byEmail = (email) => [...accounts.values()].find((a) => a.email === email)

async function stillExists(id) {
  const found = await pool.query('select 1 from auth.users where id = $1', [id])
  return found.rowCount === 1
}

const authFailure = (status, code, message) =>
  json({ code: status, error_code: code, msg: message }, status)

function codeLink(redirectTo, accountId, challenge) {
  const code = randomUUID()
  codes.set(code, { accountId, challenge })
  const link = new URL(redirectTo)
  link.searchParams.set('code', code)
  return link.toString()
}

async function auth(request, url, path) {
  const body = request.method === 'GET' ? {} : await request.json().catch(() => ({}))

  if (path === '/signup') {
    if (byEmail(body.email)) return authFailure(422, 'user_already_exists', 'User already registered')
    const account = await createAccount({
      email: body.email,
      password: body.password,
      provider: 'email',
      metadata: body.data ?? {},
    })
    // Addresses at confirm.test must open an emailed link first.
    if (body.email.endsWith('@confirm.test')) {
      mail.set(body.email, codeLink(url.searchParams.get('redirect_to'), account.id, body.code_challenge))
      return json(userOf(account))
    }
    return json(sessionFor(account))
  }

  if (path === '/token') {
    const grant = url.searchParams.get('grant_type')
    if (grant === 'password') {
      const account = byEmail(body.email)
      if (!account?.password || account.password !== body.password) {
        return authFailure(400, 'invalid_credentials', 'Invalid login credentials')
      }
      return json(sessionFor(account))
    }
    if (grant === 'refresh_token') {
      const account = accounts.get(refreshTokens.get(body.refresh_token))
      if (!account) return authFailure(400, 'refresh_token_not_found', 'Invalid Refresh Token')
      return json(sessionFor(account))
    }
    if (grant === 'pkce') {
      const entry = codes.get(body.auth_code)
      codes.delete(body.auth_code)
      const challenge = createHash('sha256')
        .update(body.code_verifier ?? '')
        .digest('base64url')
      if (!entry || entry.challenge !== challenge) {
        return authFailure(400, 'bad_code_verifier', 'invalid code')
      }
      return json(sessionFor(accounts.get(entry.accountId)))
    }
  }

  // "Google": always the same person, who agrees at once.
  if (path === '/authorize') {
    const account =
      byEmail('ada.google@example.com') ??
      (await createAccount({
        email: 'ada.google@example.com',
        provider: 'google',
        metadata: { full_name: 'Ada Eze', name: 'Ada Eze' },
      }))
    const location = codeLink(
      url.searchParams.get('redirect_to'),
      account.id,
      url.searchParams.get('code_challenge'),
    )
    return new Response(null, { status: 302, headers: { location } })
  }

  if (path === '/recover') {
    const account = byEmail(body.email)
    if (account) {
      mail.set(body.email, codeLink(url.searchParams.get('redirect_to'), account.id, body.code_challenge))
    }
    return json({})
  }

  const account = accounts.get(claimsOf(request)?.sub)
  if (!account || !(await stillExists(account.id))) {
    return authFailure(403, 'user_not_found', 'User from sub claim in JWT does not exist')
  }
  if (path === '/logout') return new Response(null, { status: 204 })
  if (path === '/user') {
    if (request.method === 'PUT' && body.password) {
      if (body.password === account.password) {
        return authFailure(422, 'same_password', 'New password should be different')
      }
      account.password = body.password
    }
    return json(userOf(account))
  }
  return authFailure(404, 'not_found', `Not imitated: ${path}`)
}

/* --------------------------------------------------------------- database */

/** Runs SQL the way the Data API would for this caller. */
async function asCaller(claims, work) {
  const client = await pool.connect()
  try {
    await client.query('begin')
    await client.query(`set local role ${claims ? 'authenticated' : 'anon'}`)
    await client.query(
      "select set_config('request.jwt.claim.sub', $1, true), set_config('request.jwt.claim.email', $2, true)",
      [claims?.sub ?? '', claims?.email ?? ''],
    )
    const result = await work(client)
    await client.query('commit')
    return result
  } catch (error) {
    await client.query('rollback')
    throw error
  } finally {
    client.release()
  }
}

async function rpc(request, name) {
  const args = await request.json().catch(() => ({}))
  const names = Object.keys(args)
  if (!/^app_\w+$/.test(name) || !names.every((n) => /^p_\w+$/.test(n))) {
    return json({ code: 'PGRST202', message: 'No such function' }, 404)
  }
  const list = names.map((n, i) => `${n} => $${i + 1}`).join(', ')
  const claims = claimsOf(request)
  try {
    const result = await asCaller(claims, (client) =>
      client.query(
        `select to_jsonb(public.${name}(${list}))::text as result`,
        names.map((n) => args[n]),
      ),
    ).catch(async (error) => {
      // A function that returns nothing cannot be turned into JSON.
      if (!/to_jsonb|polymorphic|type void/.test(error.message)) throw error
      await asCaller(claims, (client) =>
        client.query(`select public.${name}(${list})`, names.map((n) => args[n])),
      )
      return { rows: [{ result: null }] }
    })
    return new Response(result.rows[0].result ?? 'null', {
      headers: { 'content-type': 'application/json' },
    })
  } catch (error) {
    const status = error.code === '42501' ? (claims ? 403 : 401) : error.code === '42883' ? 404 : 400
    return json(
      {
        code: error.code === '42883' ? 'PGRST202' : error.code,
        message: error.message,
        details: error.detail ?? null,
        hint: error.hint ?? null,
      },
      status,
    )
  }
}

/* ---------------------------------------------------------------- storage */

async function storage(request, path) {
  const publicFile = path.match(/^\/object\/public\/(.+)$/)
  if (publicFile) {
    const file = files.get(decodeURIComponent(publicFile[1]))
    if (!file) return json({ message: 'Object not found' }, 404)
    return new Response(file.bytes, { headers: { 'content-type': file.type } })
  }

  const object = path.match(/^\/object\/([^/]+)(?:\/(.+))?$/)
  if (!object) return json({ message: 'Not imitated' }, 404)
  const [, bucket, name] = object
  const claims = claimsOf(request)

  if (request.method === 'POST' && name) {
    const form = await request.formData()
    const file = [...form.values()].find((value) => typeof value !== 'string')
    const { rows } = await pool.query(
      'select file_size_limit, allowed_mime_types from storage.buckets where id = $1',
      [bucket],
    )
    if (file.size > Number(rows[0].file_size_limit)) {
      return json({ statusCode: '413', message: 'The object exceeded the maximum allowed size' }, 413)
    }
    if (!rows[0].allowed_mime_types.includes(file.type)) {
      return json({ statusCode: '415', message: `mime type ${file.type} is not supported` }, 415)
    }
    try {
      await asCaller(claims, (client) =>
        client.query('insert into storage.objects (bucket_id, name) values ($1, $2)', [bucket, name]),
      )
    } catch (error) {
      return json({ statusCode: '403', message: error.message }, 400)
    }
    files.set(`${bucket}/${name}`, { type: file.type, bytes: Buffer.from(await file.arrayBuffer()) })
    return json({ Key: `${bucket}/${name}`, Id: randomUUID() })
  }

  if (request.method === 'DELETE') {
    const { prefixes = [] } = await request.json()
    const { rows } = await asCaller(claims, (client) =>
      client.query(
        'delete from storage.objects where bucket_id = $1 and name = any($2) returning name',
        [bucket, prefixes],
      ),
    )
    for (const row of rows) files.delete(`${bucket}/${row.name}`)
    return json(rows)
  }

  return json({ message: 'Not imitated' }, 404)
}

/* ------------------------------------------------------------------ tests */

/** Lets a test look behind the app, or act as the person running RELLO. */
async function testing(request, url, path) {
  if (path === '/reset') {
    await reset()
    return json({})
  }
  if (path === '/sql') {
    const { sql, values } = await request.json()
    return json((await pool.query(sql, values)).rows)
  }
  if (path === '/files') return json([...files.keys()])
  if (path === '/mail') return json({ link: mail.get(url.searchParams.get('to')) ?? null })
  return json({}, 404)
}

/* ----------------------------------------------------------------- server */

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

async function route(request) {
  const url = new URL(request.url)
  const [, area, version] = url.pathname.split('/')
  const after = (prefix) => url.pathname.slice(prefix.length)
  if (area === 'auth' && version === 'v1') return auth(request, url, after('/auth/v1'))
  if (url.pathname.startsWith('/rest/v1/rpc/')) return rpc(request, after('/rest/v1/rpc/'))
  if (area === 'storage' && version === 'v1') return storage(request, after('/storage/v1'))
  if (area === 'test') return testing(request, url, after('/test'))
  if (url.pathname === '/ready') return json({})
  return json({ message: 'Not found' }, 404)
}

await reset()

createServer(async (incoming, outgoing) => {
  const cors = {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'access-control-allow-headers': incoming.headers['access-control-request-headers'] ?? '*',
  }
  if (incoming.method === 'OPTIONS') {
    outgoing.writeHead(204, cors).end()
    return
  }
  try {
    const chunks = []
    for await (const chunk of incoming) chunks.push(chunk)
    const request = new Request(`http://127.0.0.1:${PORT}${incoming.url}`, {
      method: incoming.method,
      headers: incoming.headers,
      body: chunks.length ? Buffer.concat(chunks) : undefined,
    })
    const response = await route(request)
    outgoing.writeHead(response.status, { ...Object.fromEntries(response.headers), ...cors })
    outgoing.end(Buffer.from(await response.arrayBuffer()))
  } catch (error) {
    console.error(incoming.method, incoming.url, error)
    outgoing.writeHead(500, cors).end(JSON.stringify({ message: String(error) }))
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Stand-in ready on ${PORT}`))
