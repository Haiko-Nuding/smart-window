import { useRoute, useRouter } from 'vue-router'
import { createTabSwipeHandlers } from '../utils/tabSwipe'

export function useTabSwipe(toolbar = false) {
  const route = useRoute()
  const router = useRouter()

  return createTabSwipeHandlers({
    currentTab: () => route.name,
    navigate: (name) => {
      void router.push({ name })
    },
    viewportWidth: () => window.innerWidth,
    toolbar,
  })
}
