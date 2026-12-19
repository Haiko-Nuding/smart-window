<script setup lang="ts">
import type { NavigationIconName } from '../../types/context'

defineProps<{ name: NavigationIconName }>()
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    class="navigation-icon"
    fill="none"
    stroke="currentColor"
    stroke-width="1.7"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <template v-if="name === 'dashboard'">
      <rect x="3" y="3" width="7" height="7" rx="1.4" />
      <rect x="14" y="3" width="7" height="7" rx="1.4" />
      <rect x="3" y="14" width="7" height="7" rx="1.4" />
      <rect x="14" y="14" width="7" height="7" rx="1.4" />
    </template>
    <path v-else-if="name === 'cube'" d="m12 3 9 5v8l-9 5-9-5V8l9-5ZM3 8l9 5 9-5M12 13v8" />
    <path
      v-else-if="name === 'bell'"
      d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4M3 5l2-2M19 3l2 2"
    />
    <path v-else-if="name === 'home'" d="m3 10 9-7 9 7M5 9v11h14V9M10 20v-7h4v7" />
    <path v-else-if="name === 'shopping-bag'" d="M5 7h14l1.5 14h-17L5 7ZM9 8V6a3 3 0 0 1 6 0v2" />
    <path v-else-if="name === 'activity'" d="M2 12h5l3-7 4 14 3-7h5" />
    <template v-else-if="name === 'people'">
      <circle cx="9" cy="7" r="3" />
      <path d="M2 20v-2a7 7 0 0 1 14 0v2M17 4a3 3 0 0 1 0 6M18 14a5 5 0 0 1 4 5v1" />
    </template>
    <path v-else-if="name === 'close'" d="m6 6 12 12M18 6 6 18" />
  </svg>
</template>

<style scoped>
.navigation-icon {
  width: 24px;
  height: 24px;
  flex-shrink: 0;
}
</style>
