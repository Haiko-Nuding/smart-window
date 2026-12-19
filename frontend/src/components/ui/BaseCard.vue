<script setup lang="ts">
import { f7Card } from 'framework7-vue'

withDefaults(
  defineProps<{
    variant?: 'default' | 'room' | 'stat' | 'compact'
    tone?: 'default' | 'neutral' | 'open' | 'closed' | 'unknown' | 'warning' | 'critical'
    stale?: boolean
    as?: 'article' | 'section' | 'div' | 'details'
  }>(),
  { variant: 'default', tone: 'default', as: 'article' },
)
</script>

<template>
  <component
    :is="as === 'article' ? f7Card : as"
    :role="as === 'article' ? 'article' : undefined"
    class="sw-card"
    :class="[variant, 'tone-' + tone, { stale }]"
    ><slot
  /></component>
</template>

<style scoped>
.sw-card {
  min-width: 0;
  margin: 0;
  box-shadow: none;
  border: 1px solid var(--sw-border);
  border-radius: var(--sw-radius-card);
  padding: 18px;
  background: var(--sw-surface);
}

.sw-card.room {
  border-radius: var(--sw-radius-room);
  padding: 16px;
  box-shadow: 0 4px 18px #202c2b08;
}

.sw-card.stat {
  border-radius: var(--sw-radius-stat);
  padding: 15px 13px;
  background: var(--sw-neutral);
}

.sw-card.compact {
  border-radius: 14px;
  padding: 12px;
}

.sw-card.tone-neutral {
  background: var(--sw-neutral);
}

.sw-card.tone-open {
  background: var(--sw-open-bg);
}

.sw-card.tone-closed {
  background: var(--sw-closed-bg);
}

.sw-card.tone-critical {
  background: var(--sw-critical-bg);
}

.sw-card.tone-unknown {
  background: var(--sw-unknown-bg);
}

.sw-card.tone-warning {
  background: var(--sw-warning-bg);
}

.sw-card.stale {
  border-style: dashed;
}

@media (max-width: 340px) {
  .sw-card.room {
    padding: 12px;
  }
}

@media (min-width: 640px) {
  .sw-card.stat {
    padding: 22px;
  }

  .sw-card.room {
    padding: 18px;
  }
}

@media (min-width: 900px) {
  .sw-card.room {
    padding: 24px;
  }
}
</style>
