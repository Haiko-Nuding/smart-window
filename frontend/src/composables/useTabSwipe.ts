import { useRoute, useRouter } from 'vue-router'
import { appContexts, contextForTab } from '../config/appContexts'
import { createTabSwipeHandlers } from '../utils/tabSwipe'

export function useTabSwipe(toolbar = false) {
  const route = useRoute()
  const router = useRouter()

  return createTabSwipeHandlers({
    tabs: () => appContexts[contextForTab(route.name) ?? 'home'].tabs.map((tab) => tab.name),
    currentTab: () => route.name,
    navigate: (name) => {
      void router.push({ name })
    },
    viewportWidth: () => window.innerWidth,
    toolbar,
  })
}
