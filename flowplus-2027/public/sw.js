// Pages: network first, last saved copy when offline. Fonts and build files: cache first.
// Never touches /api, /account or /auth, so nothing private about an account is kept.
const CACHE = 'fp2027-v1'
const SKIP = /^\/(api|account|auth)(\/|$)/

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()))
})
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin || SKIP.test(url.pathname)) return
  const keep = (res) => {
    if (res.ok && !res.redirected) {
      const copy = res.clone()
      e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy)))
    }
    return res
  }
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(keep).catch(async () => (await caches.match(e.request)) ?? (await caches.match('/')) ?? Response.error()))
  } else if (/^\/(_next\/static|fonts|icons)\//.test(url.pathname)) {
    e.respondWith(caches.match(e.request).then((hit) => hit ?? fetch(e.request).then(keep)))
  }
})
