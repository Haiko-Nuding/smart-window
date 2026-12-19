import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { Swiper, SwiperOptions } from 'swiper/types'
import { interactiveSelector } from '../utils/tabSwipe'
import { contextForTab, tabIndex, tabName } from '../config/appContexts'
import type { ContextId } from '../types/context'

/** Framework7 owns the gesture and slide animation; Vue Router owns the URL. */
export function useSwipeableTabs(context: ContextId) {
  const router = useRouter()
  const route = useRoute()
  const activeIndex = computed(() => Math.max(0, tabIndex(context, route.name)))
  const floorplanVisible = ref(context === 'home' && activeIndex.value === 1)
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let slider: Swiper | undefined
  let settleFrame = 0
  let disposed = false

  function showPreview() {
    // Mount the 3D view before it is exposed by a drag, not after navigation.
    if (context === 'home') floorplanVisible.value = true
  }

  function settle(instance: Swiper) {
    floorplanVisible.value = context === 'home' && instance.activeIndex === 1
  }

  function syncRoute(instance: Swiper) {
    const next = tabName(context, instance.activeIndex)
    if (!next || next === route.name || disposed || contextForTab(route.name) !== context) return
    void router.push({ name: next }).then(() => {
      // A rejected/redirected route must not leave the slider out of sync.
      if (
        !disposed &&
        !instance.destroyed &&
        contextForTab(route.name) === context &&
        instance.activeIndex !== activeIndex.value
      ) {
        instance.slideTo(activeIndex.value, instance.params.speed)
      }
    })
  }

  const swiperParams: SwiperOptions = {
    initialSlide: activeIndex.value,
    slidesPerView: 1,
    loop: false,
    speed: motion.matches ? 0 : 300,
    threshold: 8,
    touchAngle: 40,
    longSwipesMs: 0,
    longSwipesRatio: 0.22,
    shortSwipes: false,
    resistanceRatio: 0.5,
    simulateTouch: false,
    noSwiping: true,
    noSwipingSelector: interactiveSelector,
    edgeSwipeDetection: true,
    edgeSwipeThreshold: 24,
    touchStartPreventDefault: false,
    a11y: { enabled: false },
    on: {
      init(instance) {
        slider = instance
        settle(instance)
      },
      sliderFirstMove: showPreview,
      beforeTransitionStart: showPreview,
      slideChange(instance) {
        if (instance.activeIndex === 1) showPreview()
        syncRoute(instance)
      },
      transitionEnd: settle,
      touchEnd(instance) {
        // A cancelled/no-op gesture may not start a transition.
        cancelAnimationFrame(settleFrame)
        settleFrame = requestAnimationFrame(() => {
          if (!disposed && !instance.destroyed && !instance.animating) settle(instance)
        })
      },
    },
  }

  watch(activeIndex, (index) => {
    if (
      !slider ||
      slider.destroyed ||
      contextForTab(route.name) !== context ||
      slider.activeIndex === index
    )
      return
    showPreview()
    slider.slideTo(index, slider.params.speed)
  })

  function updateMotion() {
    if (slider && !slider.destroyed) slider.params.speed = motion.matches ? 0 : 300
  }
  motion.addEventListener('change', updateMotion)
  onBeforeUnmount(() => {
    disposed = true
    motion.removeEventListener('change', updateMotion)
    cancelAnimationFrame(settleFrame)
  })

  return { activeIndex, floorplanVisible, swiperParams }
}
