<script setup lang="ts">
import type { Connection } from '../../types/api'
import StatusDot from '../ui/StatusDot.vue'
defineProps<{ backend: Connection; homeAssistant: Connection }>()
const labels = {
  pending: 'Wird geprüft',
  online: 'Online',
  unconfirmed: 'Nicht bestätigt',
}
</script>
<template>
  <section class="connections" aria-label="Verbindungsstatus">
    <div>
      <StatusDot :status="backend" /><span
        >Backend <strong>{{ labels[backend] }}</strong></span
      >
    </div>
    <div>
      <StatusDot :status="homeAssistant" /><span
        >Home Assistant <strong>{{ labels[homeAssistant] }}</strong></span
      >
    </div>
  </section>
</template>
<style scoped>
.connections {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  justify-content: center;
  border-block: 1px solid var(--sw-border);
  padding: 13px 4px;
}

.connections div {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 0.75rem;
  color: var(--sw-muted);
}

strong {
  font-weight: 650;
  color: var(--sw-ink);
}
</style>
