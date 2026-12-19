import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createSettingsController } from '../src/composables/settingsController.ts'

const initial = {
  enabled: true,
  evening_enabled: true,
  reminder_time: '16:00:00',
  normal_temperature_c: 25,
  critical_temperature_c: 0,
  normal_delay_seconds: 300,
  critical_delay_seconds: 60,
  outage_delay_seconds: 120,
  hysteresis_c: 0.5,
  override_end_time: '21:00:00',
}
const pause = (ms = 40) => new Promise((resolve) => setTimeout(resolve, ms))

function fixture(t, save) {
  const writes = []
  let refreshed = 0
  const state = createSettingsController(
    {
      load: async () => ({ ...initial }),
      save: async (draft) => {
        writes.push({ ...draft })
        return save ? save(draft) : draft
      },
    },
    () => {
      refreshed++
    },
    10,
  )
  t.after(state.dispose)
  return { state, writes, refreshed: () => refreshed }
}

test('initial load does not write; rapid edits debounce into one full update', async (t) => {
  const { state, writes, refreshed } = fixture(t)
  await state.load()
  await pause()
  assert.equal(writes.length, 0)
  assert.equal(state.settings.value.reminder_time, '16:00')
  state.settings.value.normal_temperature_c = 24
  state.settings.value.normal_temperature_c = 23
  state.settings.value.enabled = false
  await pause()
  assert.equal(writes.length, 1)
  assert.equal(writes[0].normal_temperature_c, 23)
  assert.equal(writes[0].enabled, false)
  assert.equal(state.pending.value, false)
  assert.equal(refreshed(), 1)
})

test('blank, out-of-range and inconsistent settings never write', async (t) => {
  const { state, writes } = fixture(t)
  await state.load()
  state.settings.value.normal_temperature_c = NaN
  await pause()
  assert.ok(state.validation.value)
  state.settings.value.normal_temperature_c = 10
  state.settings.value.critical_temperature_c = 11
  await pause()
  assert.equal(writes.length, 0)
  state.settings.value.critical_temperature_c = 5
  await pause()
  assert.equal(writes.length, 1)
  assert.equal(state.validation.value, '')
})

test('in-flight update preserves newer edits and serializes the next save', async (t) => {
  let resolveFirst
  let started
  const firstStarted = new Promise((resolve) => {
    started = resolve
  })
  let count = 0
  const { state, writes } = fixture(t, (draft) => {
    if (++count === 1)
      return new Promise((resolve) => {
        resolveFirst = () => resolve({ ...draft, reminder_time: '16:00:00' })
        started()
      })
    return draft
  })
  await state.load()
  state.settings.value.enabled = false
  await firstStarted
  state.settings.value.normal_temperature_c = 22
  await pause()
  assert.equal(writes.length, 1)
  resolveFirst()
  await pause()
  assert.equal(writes.length, 2)
  assert.equal(writes[1].normal_temperature_c, 22)
  assert.equal(state.settings.value.normal_temperature_c, 22)
  assert.equal(state.pending.value, false)
})

test('a failed write keeps the draft and requires retry without looping', async (t) => {
  let failed = true
  const { state, writes } = fixture(t, (draft) => {
    if (failed) throw new Error('HTTP 503')
    return draft
  })
  await state.load()
  state.settings.value.enabled = false
  await pause()
  assert.match(state.saveError.value, /503/)
  assert.equal(state.settings.value.enabled, false)
  assert.equal(state.pending.value, true)
  await pause()
  assert.equal(writes.length, 1)
  failed = false
  await state.save()
  assert.equal(writes.length, 2)
  assert.equal(state.saveError.value, '')
  assert.equal(state.pending.value, false)
})

test('reverting an invalid draft restores confirmed values without a PUT', async (t) => {
  const { state, writes } = fixture(t)
  await state.load()
  state.settings.value.normal_temperature_c = NaN
  state.resetDraft()
  await pause()
  assert.equal(writes.length, 0)
  assert.equal(state.pending.value, false)
})
