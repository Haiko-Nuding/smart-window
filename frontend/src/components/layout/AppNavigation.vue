<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { f7Toolbar, f7Badge } from 'framework7-vue'
import { useTabSwipe } from '../../composables/useTabSwipe'

defineProps<{ count: number; stale: boolean }>()
const tabSwipe = useTabSwipe(true)
</script>
<template>
  <f7Toolbar
    tabbar
    icons
    bottom
    class="sw-tabbar safe-areas"
    role="navigation"
    aria-label="Hauptnavigation"
    @touchstart.passive="tabSwipe.start"
    @touchmove="tabSwipe.move"
    @touchend="tabSwipe.end"
    @touchcancel="tabSwipe.cancel"
  >
    <RouterLink to="/" class="tab-link sw-tab external" exact-active-class="tab-link-active">
      <span class="sw-tab-icon">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="3" width="7" height="7" rx="1.4" />
          <rect x="14" y="3" width="7" height="7" rx="1.4" />
          <rect x="3" y="14" width="7" height="7" rx="1.4" />
          <rect x="14" y="14" width="7" height="7" rx="1.4" />
        </svg>
      </span>
      <span class="tabbar-label">Dashboard</span>
    </RouterLink>
    <RouterLink to="/3d" class="tab-link sw-tab external" exact-active-class="tab-link-active">
      <span class="sw-tab-icon">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m12 3 9 5v8l-9 5-9-5V8l9-5ZM3 8l9 5 9-5M12 13v8" />
        </svg>
      </span>
      <span class="tabbar-label">3D View</span>
    </RouterLink>
    <RouterLink to="/alerts" class="tab-link sw-tab external" exact-active-class="tab-link-active">
      <span class="sw-tab-icon">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4M3 5l2-2M19 3l2 2" />
        </svg>
        <f7Badge
          v-if="count > 0 && !stale"
          color="red"
          class="alert-badge"
          :aria-label="count + ' unbestätigte Meldungen'"
          >{{ count > 99 ? '99+' : count }}</f7Badge
        >
      </span>
      <span class="tabbar-label">Warnlogik</span>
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

.sw-tab-icon svg {
  width: 24px;
  height: 24px;
  fill: none;
  stroke: currentcolor;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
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
}
</style>
