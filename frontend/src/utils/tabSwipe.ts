export const tabs = ['dashboard', 'floorplan', 'alerts'] as const
type TabName = (typeof tabs)[number]

const MIN_DISTANCE = 52
const AXIS_RATIO = 1.3
const AXIS_THRESHOLD = 10
const EDGE_MARGIN = 24

// These controls have their own touch gestures or need reliable taps.
export const interactiveSelector = [
  'a',
  'button',
  'input',
  'select',
  'textarea',
  'label',
  'summary',
  '[contenteditable]:not([contenteditable="false"])',
  '[role="button"]',
  '[role="switch"]',
  '.swipeout',
  '.toggle',
  '.fp-stage',
  '[data-no-tab-swipe]',
].join(',')

interface SwipeOptions {
  currentTab: () => unknown
  navigate: (tab: TabName) => void
  viewportWidth: () => number
  toolbar?: boolean
}

interface Gesture {
  id: number
  x: number
  y: number
  tab: unknown
  horizontal: boolean
}

export function tabIndex(name: unknown): number {
  return tabs.findIndex((tab) => tab === name)
}

export function tabName(index: number): TabName | undefined {
  return tabs[index]
}

export function adjacentTab(tab: unknown, dx: number, dy: number): TabName | undefined {
  if (Math.abs(dx) < MIN_DISTANCE || Math.abs(dx) < Math.abs(dy) * AXIS_RATIO) return
  const index = tabIndex(tab)
  if (index < 0) return
  return tabs[index + (dx < 0 ? 1 : -1)]
}

/** Keep touch handling independent of the router so the gesture can be tested. */
export function createTabSwipeHandlers(options: SwipeOptions) {
  let gesture: Gesture | undefined

  function cancel() {
    gesture = undefined
  }

  function start(event: TouchEvent) {
    cancel()
    if (event.touches.length !== 1) return
    const touch = event.touches[0]
    if (touch.clientX < EDGE_MARGIN || touch.clientX > options.viewportWidth() - EDGE_MARGIN) return
    const target = event.target as Element | null
    if (!options.toolbar && target?.closest?.(interactiveSelector)) return
    gesture = {
      id: touch.identifier,
      x: touch.clientX,
      y: touch.clientY,
      tab: options.currentTab(),
      horizontal: false,
    }
  }

  function move(event: TouchEvent) {
    if (!gesture) return
    if (event.touches.length !== 1 || event.touches[0].identifier !== gesture.id) {
      cancel()
      return
    }
    const touch = event.touches[0]
    const dx = touch.clientX - gesture.x
    const dy = touch.clientY - gesture.y
    if (!gesture.horizontal) {
      if (Math.abs(dy) >= AXIS_THRESHOLD && Math.abs(dy) >= Math.abs(dx)) {
        cancel()
        return
      }
      if (Math.abs(dx) < AXIS_THRESHOLD || Math.abs(dx) < Math.abs(dy) * AXIS_RATIO) return
      gesture.horizontal = true
    }
    // Only suppress the browser gesture once horizontal intent is established.
    if (event.cancelable) event.preventDefault()
    else cancel()
  }

  function end(event: TouchEvent) {
    const previous = gesture
    cancel()
    if (!previous || !previous.horizontal || event.touches.length !== 0) return
    const touch = Array.from(event.changedTouches).find((item) => item.identifier === previous.id)
    if (!touch || previous.tab !== options.currentTab()) return
    // Prevent the synthesized click on the original tab after a swipe, including at a boundary.
    if (event.cancelable) event.preventDefault()
    const tab = adjacentTab(previous.tab, touch.clientX - previous.x, touch.clientY - previous.y)
    if (tab) options.navigate(tab)
  }

  return { start, move, end, cancel }
}
