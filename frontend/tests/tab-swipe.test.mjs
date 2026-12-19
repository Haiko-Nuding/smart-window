import assert from 'node:assert/strict'
import { test } from 'node:test'
import { adjacentTab, createTabSwipeHandlers } from '../src/utils/tabSwipe.ts'
import { appContexts, contextForTab, tabIndex, tabName } from '../src/config/appContexts.ts'

const names = (context) => appContexts[context].tabs.map((tab) => tab.name)

function fixture(initial = 'floorplan', toolbar = false) {
  let tab = initial
  const visits = []
  const handlers = createTabSwipeHandlers({
    tabs: () => names(contextForTab(tab) ?? 'home'),
    currentTab: () => tab,
    navigate: (next) => {
      visits.push(next)
      tab = next
    },
    viewportWidth: () => 390,
    toolbar,
  })
  const touch = (x, y, identifier = 1) => ({ clientX: x, clientY: y, identifier })
  const event = (type, x, y, { interactive = false, multiple = false, cancelable = true } = {}) => {
    const point = touch(x, y)
    return {
      target: { closest: () => (interactive ? {} : null) },
      touches: type === 'end' ? [] : multiple ? [point, touch(100, 100, 2)] : [point],
      changedTouches: [point],
      cancelable,
      prevented: false,
      preventDefault() {
        this.prevented = true
      },
    }
  }
  const swipe = (from, to, options) => {
    handlers.start(event('start', ...from, options))
    const move = event('move', ...to, options)
    handlers.move(move)
    const end = event('end', ...to, options)
    handlers.end(end)
    return { move, end }
  }
  return { handlers, event, swipe, visits }
}

test('left advances and right moves back through all tabs, with no wrapping', () => {
  const f = fixture('dashboard')
  f.swipe([250, 100], [140, 105])
  f.swipe([250, 100], [140, 105])
  f.swipe([250, 100], [140, 105])
  f.swipe([100, 100], [210, 105])
  f.swipe([100, 100], [210, 105])
  f.swipe([100, 100], [210, 105])
  assert.deepEqual(f.visits, ['floorplan', 'alerts', 'floorplan', 'dashboard'])
})

test('vertical, diagonal, short and unknown-route gestures do not navigate', () => {
  const f = fixture()
  assert.equal(f.swipe([150, 100], [156, 210]).move.prevented, false)
  f.swipe([150, 100], [190, 140])
  f.swipe([150, 100], [170, 105])
  assert.deepEqual(f.visits, [])
  assert.equal(adjacentTab(names('home'), 'other', -100, 0), undefined)
})

test('controls keep their native gestures; toolbar links still allow swipes', () => {
  const f = fixture()
  const result = f.swipe([150, 100], [250, 100], { interactive: true })
  assert.equal(result.move.prevented, false)
  assert.deepEqual(f.visits, [])
  const bar = fixture('floorplan', true)
  const toolbarResult = bar.swipe([150, 100], [250, 100], { interactive: true })
  assert.equal(toolbarResult.end.prevented, true)
  assert.deepEqual(bar.visits, ['dashboard'])
})

test('taps, edge swipes, cancelled touches and multitouch never change tabs', () => {
  const f = fixture()
  f.handlers.start(f.event('start', 150, 100))
  const tap = f.event('end', 150, 100)
  f.handlers.end(tap)
  assert.equal(tap.prevented, false)
  f.swipe([10, 100], [150, 100])
  f.swipe([380, 100], [200, 100])
  f.swipe([150, 100], [250, 100], { multiple: true })
  f.handlers.start(f.event('start', 150, 100))
  f.handlers.move(f.event('move', 250, 100))
  f.handlers.cancel()
  f.handlers.end(f.event('end', 250, 100))
  assert.deepEqual(f.visits, [])
})

test('a noncancelable move and vertical scrolling before horizontal movement do not switch', () => {
  const f = fixture()
  f.swipe([150, 100], [250, 100], { cancelable: false })
  f.handlers.start(f.event('start', 150, 100))
  f.handlers.move(f.event('move', 151, 120))
  f.handlers.move(f.event('move', 250, 120))
  f.handlers.end(f.event('end', 250, 120))
  assert.deepEqual(f.visits, [])
})

test('slider and router share the same ordered tabs without wrapping', () => {
  for (const context of ['home', 'westside']) {
    assert.deepEqual(
      names(context).map((name) => tabIndex(context, name)),
      [0, 1, 2],
    )
    assert.deepEqual(
      [0, 1, 2].map((index) => tabName(context, index)),
      names(context),
    )
    assert.equal(tabName(context, -1), undefined)
    assert.equal(tabName(context, 3), undefined)
    assert.equal(tabIndex(context, 'other'), -1)
  }
  assert.equal(tabIndex('home', 'westside-live'), -1)
  assert.equal(tabIndex('westside', 'dashboard'), -1)
})

test('Westside toolbar swipes stay within Westside, with the same boundaries as Home', () => {
  const f = fixture('westside-live', true)
  f.swipe([250, 100], [140, 105])
  f.swipe([250, 100], [140, 105])
  f.swipe([250, 100], [140, 105])
  f.swipe([100, 100], [210, 105])
  f.swipe([100, 100], [210, 105])
  f.swipe([100, 100], [210, 105])
  assert.deepEqual(f.visits, [
    'westside-family',
    'westside-alerts',
    'westside-family',
    'westside-live',
  ])
})
