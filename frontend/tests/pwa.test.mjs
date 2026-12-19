import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
const root = new URL('../public/', import.meta.url)
const origin = 'http://localhost:18080'
const source = readFileSync(new URL('sw.js', root), 'utf8')
function worker(fetcher = async () => new Response('network')) {
  const handlers = {},
    deleted = [],
    stored = []
  const offline = new Response('offline')
  const cache = { match: async () => offline, put: async (...args) => stored.push(args) }
  vm.runInNewContext(source, {
    URL,
    Request,
    Response,
    fetch: fetcher,
    self: {
      location: { origin },
      clients: { claim: async () => {} },
      addEventListener: (name, handler) => {
        handlers[name] = handler
      },
    },
    caches: {
      open: async () => cache,
      keys: async () => ['other-app', 'smart-window-offline-v0', 'smart-window-offline-v1'],
      delete: async (key) => deleted.push(key),
    },
  })
  const request = (path, method = 'GET', mode = 'navigate') => {
    let result
    handlers.fetch({
      request: { url: new URL(path, origin).href, method, mode },
      respondWith: (value) => {
        result = value
      },
    })
    return result
  }
  const lifecycle = (name) => {
    let pending
    handlers[name]({
      waitUntil: (value) => {
        pending = value
      },
    })
    return pending
  }
  return { request, lifecycle, deleted, stored }
}
test('manifest and icon sizes', () => {
  const m = JSON.parse(readFileSync(new URL('manifest.webmanifest', root)))
  assert.equal(m.display, 'standalone')
  assert.equal(m.start_url, '/') // Bare launch allows the saved context; explicit hashes deep-link.
  for (const i of m.icons) {
    const png = readFileSync(new URL(i.src.slice(1), root))
    const [w, h] = i.sizes.split('x').map(Number)
    assert.equal(png.readUInt32BE(16), w)
    assert.equal(png.readUInt32BE(20), h)
  }
})
test('API, writes, assets and external requests bypass worker', () => {
  const w = worker()
  for (const [path, method, mode] of [
    ['/api/v1/status', 'GET', 'navigate'],
    ['/api/v1/settings', 'PUT', 'cors'],
    ['/', 'POST', 'navigate'],
    ['/assets/main.js', 'GET', 'cors'],
    ['/vendor/floorplan-3d/floorplan-3d.js', 'GET', 'cors'],
    ['https://example.org/', 'GET', 'navigate'],
  ])
    assert.equal(w.request(path, method, mode), undefined)
})
test('navigation returns network result including HTTP errors', async () => {
  const w = worker(async () => new Response('unauthorized', { status: 401 }))
  assert.equal((await w.request('/')).status, 401)
})
test('offline navigation returns static fallback', async () => {
  const w = worker(async () => {
    throw new Error('offline')
  })
  assert.equal(await (await w.request('/')).text(), 'offline')
})
test('install caches only the offline page; rejects invalid response', async () => {
  const w = worker(
    async () => new Response('offline', { headers: { 'content-type': 'text/html' } }),
  )
  await w.lifecycle('install')
  assert.equal(w.stored.length, 1)
  assert.equal(w.stored[0][0], '/pwa/offline.html')
  await assert.rejects(
    worker(async () => new Response('not found', { status: 404 })).lifecycle('install'),
  )
})
test('activation removes only old Smart Window caches', async () => {
  const w = worker()
  await w.lifecycle('activate')
  assert.deepEqual(w.deleted, ['smart-window-offline-v0'])
})
