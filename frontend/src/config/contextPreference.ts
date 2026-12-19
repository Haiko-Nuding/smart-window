import type { ContextId } from '../types/context'

export const CONTEXT_STORAGE_KEY = 'smart-window.active-context'

type ContextStorage = Pick<Storage, 'getItem' | 'setItem'>

// Explicit hash routes always win, including a direct link to the Home dashboard.
export function contextToRestore(
  hash: string,
  storage: Pick<ContextStorage, 'getItem'>,
): ContextId | undefined {
  if (hash && hash !== '#') return
  try {
    const saved = storage.getItem(CONTEXT_STORAGE_KEY)
    if (saved === 'home' || saved === 'westside') return saved
  } catch {
    // Private browsing / blocked storage must never prevent startup.
  }
}

export function storeContext(storage: Pick<ContextStorage, 'setItem'>, context: ContextId) {
  try {
    storage.setItem(CONTEXT_STORAGE_KEY, context)
  } catch {
    // Context switching still works without persistence.
  }
}
