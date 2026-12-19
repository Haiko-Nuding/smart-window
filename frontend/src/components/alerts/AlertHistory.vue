<script setup lang="ts">
import type { Snapshot, AlertEvent } from '../../types/monitoring'
import { alertLabels, resolutionLabels } from '../../utils/alertLabels'
import { formatStamp } from '../../utils/format'
import BaseCard from '../ui/BaseCard.vue'
const props = defineProps<{
  snapshot: Snapshot | null
  history: AlertEvent[]
}>()
function roomName(id: string) {
  return props.snapshot?.rooms.find((r) => r.room_id === id)?.name ?? id
}
</script>
<template>
  <BaseCard v-if="snapshot" as="details" class="event-history">
    <summary>Meldungshistorie (letzte 100)</summary>
    <p v-if="!history.length" class="sw-hint">Noch keine Ereignisse.</p>
    <div v-for="event in history" :key="event.id" class="history-entry">
      <strong
        >{{ alertLabels[event.kind] }} · {{ roomName(event.room_id) }}</strong
      >
      <p class="sw-hint">
        {{ formatStamp(event.created_at) }} ·
        {{
          event.resolved_at
            ? 'Aufgelöst ' + formatStamp(event.resolved_at)
            : 'Aktiv'
        }}{{ event.acknowledged_at ? ' · Bestätigt' : '' }}
      </p>
      <p v-if="event.resolution" class="sw-hint">
        Grund: {{ resolutionLabels[event.resolution] ?? event.resolution }}
      </p>
    </div>
  </BaseCard>
</template>
<style scoped>
.event-history {
  margin: 18px 0;
}
.event-history summary {
  cursor: pointer;
  font-weight: 700;
}
.history-entry {
  padding: 12px 0;
  border-top: 1px solid var(--sw-border);
}
</style>
