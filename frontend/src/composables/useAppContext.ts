import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { contextForTab, firstTab } from '../config/appContexts'
import type { ContextId } from '../types/context'

/** The current route is the only source of truth for context and tab selection. */
export function useAppContext() {
  const route = useRoute()
  const router = useRouter()
  const activeContext = computed(() => contextForTab(route.name) ?? 'home')

  function switchContext(context: ContextId) {
    if (context === activeContext.value) return
    return router.push({ name: firstTab(context) })
  }

  return { activeContext, switchContext }
}
