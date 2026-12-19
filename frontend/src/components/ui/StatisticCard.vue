<script setup lang="ts">
import BaseCard from './BaseCard.vue'
defineProps<{
  label: string
  value: number
  total: number
  note: string
  tone?: 'default' | 'open' | 'closed' | 'unknown'
  stale?: boolean
}>()
</script>
<template>
  <BaseCard variant="stat" :tone="tone" :stale="stale">
    <p>{{ label }}</p>
    <strong :class="tone"
      >{{ value }} <small>/ {{ total }}</small></strong
    >
    <span>{{ note }}</span>
  </BaseCard>
</template>
<style scoped>
p {
  margin: 0 0 8px;
  font-size: 0.8rem;
  font-weight: 650;
  color: var(--sw-muted);
}

strong {
  display: block;
  font-size: 1.5rem;
  font-weight: 750;
  letter-spacing: -0.025em;
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
}

strong.open {
  color: var(--sw-open);
}

strong.closed {
  color: var(--sw-closed);
}

strong.unknown {
  color: var(--sw-unknown);
}

small {
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--sw-muted);
  letter-spacing: 0;
}

span {
  display: block;
  margin-top: 8px;
  color: var(--sw-muted);
  font-size: 0.72rem;
}

@media (min-width: 640px) {
  strong {
    font-size: 1.75rem;
  }
}
</style>
