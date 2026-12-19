<script setup lang="ts">
import { formatValue } from '../../utils/format'
defineProps<{ label: string; value: number | null; unit: string }>()
</script>
<template>
  <div class="metric">
    <p>{{ label }}</p>
    <strong
      >{{ formatValue(value) }}
      <small v-if="value !== null">{{ unit }}</small></strong
    >
  </div>
</template>
<style scoped>
.metric {
  min-width: 0;
  background: var(--sw-metric-bg);
  border-radius: 13px;
  padding: 13px 10px;
}
p {
  font-size: 0.7rem;
  margin: 0 0 9px;
  color: var(--sw-muted);
  overflow-wrap: anywhere;
}
strong {
  font-size: 1.35rem;
  line-height: 1.1;
  font-weight: 750;
  letter-spacing: -0.04em;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
small {
  font-size: 0.8rem;
  color: var(--sw-muted);
  font-weight: 500;
  letter-spacing: 0;
}
@media (max-width: 340px) {
  .metric {
    padding-inline: 7px;
  }
}
@media (min-width: 640px) {
  strong {
    font-size: 1.6rem;
  }
}
@media (min-width: 900px) {
  .metric {
    padding: 18px 14px;
  }
}
</style>
