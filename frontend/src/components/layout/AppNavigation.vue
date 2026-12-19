<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { f7Toolbar, f7Badge } from 'framework7-vue'
import { appContexts } from '../../config/appContexts'
import type { ContextId } from '../../types/context'
import NavigationIcon from '../ui/NavigationIcon.vue'
import { useTabSwipe } from '../../composables/useTabSwipe'

defineProps<{ context: ContextId; count: number; stale: boolean }>()
const tabSwipe = useTabSwipe(true)
</script>
<template>
  <f7Toolbar
    tabbar
    icons
    bottom
    class="sw-tabbar safe-areas"
    :class="{ 'sw-westside-tabbar': context === 'westside' }"
    role="navigation"
    :aria-label="appContexts[context].label + ' · Hauptnavigation'"
    @touchstart.passive="tabSwipe.start"
    @touchmove="tabSwipe.move"
    @touchend="tabSwipe.end"
    @touchcancel="tabSwipe.cancel"
  >
    <RouterLink
      v-for="tab in appContexts[context].tabs"
      :key="tab.name"
      :to="{ name: tab.name }"
      class="tab-link sw-tab external"
      exact-active-class="tab-link-active"
    >
      <span class="sw-tab-icon">
        <NavigationIcon :name="tab.icon" />
        <f7Badge
          v-if="tab.name === 'alerts' && count > 0 && !stale"
          color="red"
          class="alert-badge"
          :aria-label="count + ' unbestätigte Meldungen'"
          >{{ count > 99 ? '99+' : count }}</f7Badge
        >
      </span>
      <span class="tabbar-label">{{ tab.label }}</span>
    </RouterLink>
  </f7Toolbar>
</template>
<style scoped>
.sw-tabbar.toolbar-bottom {
  --f7-toolbar-bg-color: var(--sw-surface);
  --f7-toolbar-inner-padding-left: 8px;
  --f7-toolbar-inner-padding-right: 8px;
  --f7-tabbar-link-inactive-color: var(--sw-muted);
  --f7-tabbar-link-active-color: var(--sw-green);
  --f7-tabbar-link-active-bg-color: transparent;
  --f7-tabbar-label-font-size: 12px;
  --f7-tabbar-label-font-weight: 600;

  background: var(--sw-surface);
  border-top: 1px solid var(--sw-border);
}

.sw-tabbar.toolbar-bottom::before,
.sw-tabbar.toolbar-bottom::after {
  display: none;
}

.sw-tabbar.toolbar-bottom :deep(.toolbar-inner) {
  inset-inline: 0;
  max-width: 520px;
  margin-inline: auto;
  padding-block: 4px;
  gap: 4px;
}

.sw-tabbar :deep(.tab-link-highlight) {
  display: none;
}

.sw-tabbar .sw-tab {
  flex: 1 1 0;
  min-width: 0;
  gap: 4px;
  padding: 0;
  border-radius: 12px;
  text-decoration: none;
  animation: nav-context-enter 220ms ease both;
}

.sw-tab-icon {
  position: relative;
  display: grid;
  width: 58px;
  max-width: 100%;
  height: 32px;
  place-items: center;
  border-radius: 16px;
  transition: background-color 160ms ease;
}

.sw-westside-tabbar.toolbar-bottom {
  --f7-tabbar-label-font-size: clamp(9px, 2.8vw, 12px);
}

.sw-westside-tabbar .tabbar-label {
  white-space: nowrap;
}

@keyframes nav-context-enter {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

.sw-tab.tab-link-active .sw-tab-icon {
  background: var(--sw-mint);
}

.sw-tab.tab-link-active .tabbar-label {
  font-weight: 750;
}

.alert-badge {
  position: absolute;
  top: -2px;
  left: calc(50% + 7px);
}

.sw-tab:focus-visible {
  outline: 2px solid var(--sw-green);
  outline-offset: -2px;
}

@media (prefers-reduced-motion: reduce) {
  .sw-tab-icon {
    transition: none;
  }

  .sw-tabbar .sw-tab {
    animation: none;
  }
}
</style>
