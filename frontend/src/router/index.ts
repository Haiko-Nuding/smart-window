import { createRouter, createWebHashHistory } from 'vue-router'
import { contextForTab, contextList, firstTab } from '../config/appContexts'
import { contextToRestore, storeContext } from '../config/contextPreference'
import { tabViews } from '../config/tabViews'

// Read before createWebHashHistory can normalize a bare launch URL.
const storedContext = (() => {
  try {
    return contextToRestore(window.location.hash, window.localStorage)
  } catch {
    return undefined
  }
})()

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    ...contextList.flatMap((context) =>
      context.tabs.map((tab) => ({
        path: tab.path,
        name: tab.name,
        component: tabViews[tab.name],
      })),
    ),
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

let firstNavigation = true
router.beforeEach((to) => {
  if (!firstNavigation) return
  firstNavigation = false
  if (storedContext && storedContext !== 'home' && to.name === 'dashboard') {
    return { name: firstTab(storedContext), replace: true }
  }
})

router.afterEach((to, _from, failure) => {
  if (failure) return
  const context = contextForTab(to.name)
  if (!context) return
  try {
    storeContext(window.localStorage, context)
  } catch {
    // A blocked storage getter must not break navigation.
  }
})

export default router
