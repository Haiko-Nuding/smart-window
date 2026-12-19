<script setup lang="ts">
import { f7Tabs, f7Tab } from 'framework7-vue'
import { appContexts } from '../../config/appContexts'
import { tabViews } from '../../config/tabViews'
import { useSwipeableTabs } from '../../composables/useSwipeableTabs'
import type { ContextId } from '../../types/context'
import AppHero from './AppHero.vue'
import DashboardView from '../../views/DashboardView.vue'
import FloorplanView from '../../views/FloorplanView.vue'

const props = defineProps<{ context: ContextId }>()
const { activeIndex, swiperParams, floorplanVisible } = useSwipeableTabs(props.context)
</script>

<template>
  <f7Tabs swipeable :swiper-params="swiperParams" class="sw-tab-slider">
    <f7Tab
      v-for="(tab, index) in appContexts[context].tabs"
      :key="tab.name"
      :tab-active="activeIndex === index"
      class="sw-tab-panel"
      :class="{ 'sw-alert-page': tab.name === 'alerts' }"
    >
      <div class="page-content" :inert="activeIndex !== index">
        <main class="app-shell" :class="{ 'alerts-shell': tab.name === 'alerts' }">
          <template v-if="tab.name === 'dashboard'">
            <AppHero :compact="false" />
            <DashboardView :active="activeIndex === index" />
          </template>
          <template v-else-if="tab.name === 'floorplan'">
            <FloorplanView v-if="floorplanVisible" />
          </template>
          <template v-else>
            <h1 v-if="tab.name === 'alerts'" class="alerts-page-title">Warnlogik</h1>
            <component :is="tabViews[tab.name]" />
          </template>
        </main>
      </div>
    </f7Tab>
  </f7Tabs>
</template>

<style scoped>
.sw-tab-slider,
.sw-tab-panel {
  height: 100%;
  min-width: 0;
}

.sw-tab-slider {
  animation: context-enter 220ms ease both;
}

@keyframes context-enter {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

.sw-tab-panel > .page-content {
  overflow-x: hidden;
  overscroll-behavior-x: none;
}

.app-shell {
  max-width: 1040px;
  margin-inline: auto;
  padding: 16px 16px 24px;
}

.app-shell.alerts-shell {
  max-width: 700px;
  padding: 0 0 20px;
}

.alerts-page-title {
  margin: 16px 16px 8px;
  font-size: 30px;
  line-height: 1.2;
  color: var(--sw-ink);
}

@media (min-width: 640px) {
  .app-shell:not(.alerts-shell) {
    padding: 24px 28px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sw-tab-slider {
    animation: none;
  }
}
</style>
