<script setup lang="ts">
import type { WindowState } from '../../types/api'
import { windowLabels } from '../../utils/format'
defineProps<{ state: WindowState; plain?: boolean }>()
</script>
<template>
  <span class="window-badge" :class="[state, { plain }]">{{
    windowLabels[state]
  }}</span>
</template>
<style scoped>
.window-badge {
  font-size: 0.69rem;
  padding: 7px 9px;
  font-weight: 750;
  border-radius: 999px;
  white-space: nowrap;
}
.open {
  color: var(--sw-open);
  background: var(--sw-open-bg);
}
.closed {
  color: var(--sw-closed);
  background: var(--sw-closed-bg);
}
.unknown {
  color: var(--sw-unknown);
  background: var(--sw-unknown-bg);
}
.plain {
  background: transparent;
  padding: 0;
  font-size: inherit;
  font-weight: inherit;
}
</style>
