<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>
<template>
  <nav class="sw-tabbar" aria-label="Hauptnavigation">
    <div class="sw-tabbar-inner">
      <RouterLink to="/" class="sw-tab" exact-active-class="sw-tab-active">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="3" width="7" height="7" rx="1.4" />
          <rect x="14" y="3" width="7" height="7" rx="1.4" />
          <rect x="3" y="14" width="7" height="7" rx="1.4" />
          <rect x="14" y="14" width="7" height="7" rx="1.4" />
        </svg>
        <span>Dashboard</span>
      </RouterLink>
      <RouterLink to="/3d" class="sw-tab" exact-active-class="sw-tab-active">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m12 3 9 5v8l-9 5-9-5V8l9-5ZM3 8l9 5 9-5M12 13v8" />
        </svg>
        <span>3D View</span>
      </RouterLink>
      <RouterLink
        to="/alerts"
        class="sw-tab"
        exact-active-class="sw-tab-active"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4M3 5l2-2M19 3l2 2"
          />
        </svg>
        <span>Warnlogik</span>
      </RouterLink>
    </div>
  </nav>
</template>
<style scoped>
.sw-tabbar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 20;
  background: var(--sw-surface);
  border-top: 1px solid var(--sw-border);
  box-shadow: 0 -5px 24px #202c2b09;
  padding: 9px 12px calc(9px + env(safe-area-inset-bottom, 0px));
}
.sw-tabbar-inner {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  max-width: 520px;
  margin: auto;
}
.sw-tab {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 60px;
  padding: 9px 5px;
  border-radius: 14px;
  color: var(--sw-muted);
  font-size: 0.75rem;
  font-weight: 650;
  text-decoration: none;
}
.sw-tab svg {
  width: 24px;
  height: 24px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.sw-tab-active {
  background: var(--sw-mint);
  color: var(--sw-green);
}
.sw-tab:focus-visible {
  outline: 3px solid var(--sw-green);
  outline-offset: 2px;
}
@media (hover: hover) {
  .sw-tab:not(.sw-tab-active):hover {
    background: var(--sw-neutral);
  }
}
</style>
