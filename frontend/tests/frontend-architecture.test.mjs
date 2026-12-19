import { test } from 'node:test'
import assert from 'node:assert/strict'
import { apiJson, apiRequest } from '../src/services/api.ts'
import { duration, formatValue, windowLabels } from '../src/utils/format.ts'

test('API client preserves relative API prefix and no-store', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/v1/status')
    assert.equal(options.cache, 'no-store')
    assert.equal(options.signal, signal)
    return Response.json({ rooms: [] })
  })
  const signal = new AbortController().signal
  assert.deepEqual(await apiJson('/status', { signal }), { rooms: [] })
})

test('API client forwards method, JSON body and signal without injecting credentials', async (t) => {
  const signal = new AbortController().signal
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/v1/settings')
    assert.equal(options.method, 'PUT')
    assert.equal(options.body, '{"enabled":true}')
    assert.equal(options.signal, signal)
    assert.deepEqual(options.headers, { 'Content-Type': 'application/json' })
    return Response.json({ enabled: true })
  })
  assert.deepEqual(
    await apiJson('/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: '{"enabled":true}',
      signal,
    }),
    { enabled: true },
  )
})

test('non-success responses are rejected', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 403 }))
  await assert.rejects(apiRequest('/settings', { method: 'PUT' }), /HTTP 403/)
})

test('external URLs cannot be passed to the relative API helper', async () => {
  await assert.rejects(apiJson('https://example.com'), /Ungültiger API-Pfad/)
  await assert.rejects(apiJson('//example.com'), /Ungültiger API-Pfad/)
})

test('read-only utility formatting preserves zero, unknown, and window states', () => {
  assert.equal(formatValue(0), '0.00')
  assert.equal(formatValue(null), '—')
  assert.equal(formatValue(Number.NaN), '—')
  assert.equal(duration(3661), '1 Std. 1 Min. 1 Sek.')
  assert.equal(duration(null), 'Unbekannt')
  assert.equal(windowLabels.open, 'Offen')
  assert.equal(windowLabels.closed, 'Geschlossen')
})
