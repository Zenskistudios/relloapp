// Keeps an offline page and the app's own built files. Nothing personal is cached.
const CACHE = 'rello-v1'
const OFFLINE = '/offline.html'

// Some hosts redirect "offline.html" to "offline". A browser refuses a redirected
// answer for a page, so a plain copy is saved.
async function saveOfflinePage() {
  const response = await fetch(OFFLINE, { cache: 'reload' })
  if (!response.ok) throw new Error('The offline page is missing.')
  const copy = new Response(await response.blob(), { headers: response.headers })
  await (await caches.open(CACHE)).put(OFFLINE, copy)
}

self.addEventListener('install', (event) => {
  event.waitUntil(saveOfflinePage().then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE)))
    return
  }

  // Built files have a new name whenever they change, so a saved copy is safe.
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      caches.match(request).then(
        (saved) =>
          saved ??
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone()
              event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)))
            }
            return response
          }),
      ),
    )
  }
})
