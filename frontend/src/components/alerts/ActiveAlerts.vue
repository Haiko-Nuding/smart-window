<script setup lang="ts">
import type { AlertEvent, Snapshot } from '../../types/monitoring'
import { alertLabels } from '../../utils/alertLabels'
import { formatStamp } from '../../utils/format'
import BaseCard from '../ui/BaseCard.vue'
import BaseButton from '../ui/BaseButton.vue'
const props = defineProps<{
  snapshot: Snapshot | null
  active: AlertEvent[]
  monitorError: string
  acting: boolean
}>()
const emit = defineEmits<{ acknowledge: [id: string] }>()
function roomName(id: string) {
  return props.snapshot?.rooms.find((r) => r.room_id === id)?.name ?? id
}
</script>
<template>
  <section aria-label="Aktuelle Meldungen">
    <h3 class="sw-subtitle">Aktuelle Meldungen</h3>
    <p v-if="!snapshot" class="sw-hint">Warnstatus nicht bestätigt.</p>
    <p v-else-if="!monitorError && !active.length" class="sw-hint">
      Keine gespeicherten aktiven Warnungen.
    </p>
    <div class="sw-card-grid">
      <BaseCard
        v-for="event in active"
        :key="event.id"
        :tone="
          event.severity === 'critical'
            ? 'critical'
            : event.severity === 'warning'
              ? 'warning'
              : 'default'
        "
      >
        <h3>{{ alertLabels[event.kind] }}</h3>
        <p class="sw-hint">
          {{ roomName(event.room_id) }} · {{ formatStamp(event.created_at) }}
        </p>
        <p v-if="event.payload.temperature_c != null">
          Temperatur bei Auslösung:
          {{ event.payload.temperature_c.toFixed(2) }} °C
        </p>
        <BaseButton
          class="event-action"
          :disabled="acting || !!monitorError || !!event.acknowledged_at"
          @click="emit('acknowledge', event.id)"
          >{{
            event.acknowledged_at ? 'Bestätigt' : 'Warnung bestätigen'
          }}</BaseButton
        >
      </BaseCard>
    </div>
    <div v-if="snapshot?.enabled && !monitorError" class="sw-card-grid">
      <BaseCard
        v-for="room in snapshot.rooms.filter(
          (r) =>
            r.fresh &&
            !r.override_active &&
            r.level === 'none' &&
            (r.normal_since || r.critical_since),
        )"
        :key="room.room_id"
      >
        <h3>{{ room.name }} – Warnzeit läuft</h3>
        <p v-if="room.normal_since" class="sw-hint">
          Normale Warnbedingung seit {{ formatStamp(room.normal_since) }}
        </p>
        <p v-if="room.critical_since" class="sw-hint">
          Kritische Warnbedingung seit {{ formatStamp(room.critical_since) }}
        </p>
      </BaseCard>
    </div>
  </section>
</template>
<style scoped>
.event-action {
  margin-top: 12px;
}
</style>
