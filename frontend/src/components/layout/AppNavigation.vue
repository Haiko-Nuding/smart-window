<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { f7Toolbar, f7Badge } from 'framework7-vue'

defineProps<{ count: number; stale: boolean }>()
</script>
<template>
  <f7Toolbar tabbar icons bottom class="sw-tabbar" role="navigation" aria-label="Hauptnavigation">
    <RouterLink
      to="/"
      class="tab-link sw-tab external"
      exact-active-class="tab-link-active sw-tab-active"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="3" width="7" height="7" rx="1.4" />
        <rect x="14" y="3" width="7" height="7" rx="1.4" />
        <rect x="3" y="14" width="7" height="7" rx="1.4" />
        <rect x="14" y="14" width="7" height="7" rx="1.4" />
      </svg>
      <span>Dashboard</span>
    </RouterLink>
    <RouterLink
      to="/3d"
      class="tab-link sw-tab external"
      exact-active-class="tab-link-active sw-tab-active"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="m12 3 9 5v8l-9 5-9-5V8l9-5ZM3 8l9 5 9-5M12 13v8" />
      </svg>
      <span>3D View</span>
    </RouterLink>
    <RouterLink
      to="/alerts"
      class="tab-link sw-tab external"
      exact-active-class="tab-link-active sw-tab-active"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4M3 5l2-2M19 3l2 2" />
      </svg>
      <span>Warnlogik</span>
      <f7Badge
        v-if="count > 0 && !stale"
        color="red"
        class="alert-badge"
        :aria-label="count + ' unbestätigte Meldungen'"
        >{{ count > 99 ? '99+' : count }}</f7Badge
      >
    </RouterLink>
  </f7Toolbar>
</template>
<style scoped>
.sw-tabbar {
  --f7-toolbar-height: 64px;
}

.sw-tabbar :deep(.toolbar-inner) {
  max-width: 520px;
  margin-inline: auto;
}

.sw-tab {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 0.72rem;
  color: var(--sw-muted);
}

.sw-tab svg {
  width: 24px;
  height: 24px;
  fill: none;
  stroke: currentcolor;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.sw-tab.sw-tab-active {
  color: var(--sw-green);
  font-weight: 750;
  background: var(--sw-mint);
  border-radius: 12px;
}

.alert-badge {
  position: absolute;
  top: 4px;
  left: calc(50% + 7px);
}

.sw-tab:focus-visible {
  outline: 2px solid var(--sw-green);
  outline-offset: -2px;
}
</style>
