/* Smart Window PWA: cache only the public offline page, never live/private data. */
const PREFIX = 'smart-window-offline-'
const CACHE = `${PREFIX}v1`
const OFFLINE = '/pwa/offline.html'

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const response = await fetch(OFFLINE, { cache: 'reload', redirect: 'error' })
      if (
        !response.ok ||
        response.redirected ||
        !response.headers.get('content-type')?.includes('text/html')
      ) {
        throw new Error('Offline page unavailable')
      }
      const cache = await caches.open(CACHE)
      await cache.put(OFFLINE, response)
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys
          .filter((key) => key.startsWith(PREFIX) && key !== CACHE)
          .map((key) => caches.delete(key)),
      )
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)
  // Never intercept API, writes, third-party requests, renderer, or assets.
  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.pathname === '/api' ||
    url.pathname.startsWith('/api/') ||
    request.mode !== 'navigate' ||
    url.pathname !== '/'
  )
    return
  event.respondWith(
    (async () => {
      try {
        // Preserve HTTP errors and authentication redirects; fallback only on network failure.
        return await fetch(request, { cache: 'no-store' })
      } catch {
        const cache = await caches.open(CACHE)
        return (await cache.match(OFFLINE)) || Response.error()
      }
    })(),
  )
})
