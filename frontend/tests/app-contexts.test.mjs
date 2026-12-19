import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  appContexts,
  contextList,
  contextForTab,
  firstTab,
  isContextId,
} from '../src/config/appContexts.ts'
import {
  CONTEXT_STORAGE_KEY,
  contextToRestore,
  storeContext,
} from '../src/config/contextPreference.ts'

test('both contexts expose three unique, ordered routes with preserved Home URLs', () => {
  assert.deepEqual(
    appContexts.home.tabs.map((tab) => tab.path),
    ['/', '/3d', '/alerts'],
  )
  assert.deepEqual(
    appContexts.westside.tabs.map((tab) => tab.path),
    ['/westside', '/westside/family', '/westside/alerts'],
  )
  const all = contextList.flatMap((context) => context.tabs)
  assert.equal(new Set(all.map((tab) => tab.name)).size, 6)
  assert.equal(new Set(all.map((tab) => tab.path)).size, 6)
  assert.equal(firstTab('home'), 'dashboard')
  assert.equal(firstTab('westside'), 'westside-live')
  for (const context of contextList) {
    for (const tab of context.tabs) assert.equal(contextForTab(tab.name), context.id)
  }
  assert.equal(contextForTab('unknown'), undefined)
  assert.equal(isContextId('westside'), true)
  assert.equal(isContextId('unknown'), false)
})

test('a bare launch restores the previously selected context', () => {
  const values = new Map()
  const storage = {
    getItem: (key) => values.get(key),
    setItem: (key, value) => values.set(key, value),
  }
  assert.equal(contextToRestore('', storage), undefined)
  storeContext(storage, 'westside')
  assert.equal(values.get(CONTEXT_STORAGE_KEY), 'westside')
  assert.equal(contextToRestore('', storage), 'westside')
  assert.equal(contextToRestore('#', storage), 'westside')
  storeContext(storage, 'home')
  assert.equal(contextToRestore('', storage), 'home')
})

test('explicit routes win over saved contexts and invalid preferences are ignored', () => {
  const storage = { getItem: () => 'westside' }
  for (const hash of [
    '#/',
    '#/3d',
    '#/alerts',
    '#/westside',
    '#/westside/family',
    '#/westside/alerts',
  ]) {
    assert.equal(contextToRestore(hash, storage), undefined)
  }
  assert.equal(contextToRestore('', { getItem: () => 'unknown' }), undefined)
})

test('blocked browser storage cannot break launch or navigation', () => {
  const blocked = {
    getItem() {
      throw new Error('blocked')
    },
    setItem() {
      throw new Error('blocked')
    },
  }
  assert.equal(contextToRestore('', blocked), undefined)
  assert.doesNotThrow(() => storeContext(blocked, 'westside'))
})
