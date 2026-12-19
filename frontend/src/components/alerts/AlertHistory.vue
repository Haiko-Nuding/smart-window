<script setup lang="ts">
import type { Snapshot, AlertEvent } from '../../types/monitoring'
import { alertLabels, resolutionLabels } from '../../utils/alertLabels'
import { formatStamp } from '../../utils/format'
import NativeSectionTitle from '../ui/NativeSectionTitle.vue'
import { f7List, f7ListItem, f7BlockFooter } from 'framework7-vue'
const props = defineProps<{
  snapshot: Snapshot | null
  history: AlertEvent[]
}>()
function roomName(id: string) {
  return props.snapshot?.rooms.find((r) => r.room_id === id)?.name ?? id
}
</script>
<template>
  <section v-if="snapshot" aria-label="Meldungshistorie">
    <NativeSectionTitle title="Meldungshistorie" />
    <details class="history">
      <summary>Letzte 100 Meldungen</summary>
      <f7BlockFooter v-if="!history.length">Noch keine Ereignisse.</f7BlockFooter>
      <f7List v-else strong inset dividers-ios media-list>
        <f7ListItem
          v-for="event in history"
          :key="event.id"
          :title="alertLabels[event.kind] + ' · ' + roomName(event.room_id)"
          :subtitle="formatStamp(event.created_at)"
        >
          <template #text>
            {{ event.resolved_at ? 'Aufgelöst ' + formatStamp(event.resolved_at) : 'Aktiv'
            }}{{ event.acknowledged_at ? ' · Bestätigt' : '' }}
            <div v-if="event.resolution">
              Grund: {{ resolutionLabels[event.resolution] ?? event.resolution }}
            </div>
          </template>
        </f7ListItem>
      </f7List>
    </details>
  </section>
</template>

<style scoped>
.history summary {
  cursor: pointer;
  background: var(--sw-surface);
  margin-inline: 16px;
  border-radius: 12px;
  padding: 12px 16px;
  min-height: 44px;
  font-weight: 650;
}

.history :deep(.item-title) {
  white-space: normal;
}
</style>
