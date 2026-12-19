<script setup lang="ts">
import { computed } from 'vue'
import type { AlertEvent, Snapshot } from '../../types/monitoring'
import { alertLabels } from '../../utils/alertLabels'
import { formatStamp } from '../../utils/format'
import {
  f7List,
  f7ListItem,
  f7Block,
  f7BlockTitle,
  f7BlockFooter,
  f7SwipeoutActions,
  f7SwipeoutButton,
} from 'framework7-vue'

const props = defineProps<{
  snapshot: Snapshot | null
  active: AlertEvent[]
  monitorError: string
  acting: boolean
}>()
const emit = defineEmits<{ acknowledge: [id: string] }>()
const pendingRooms = computed(() =>
  props.snapshot?.enabled && !props.monitorError
    ? props.snapshot.rooms.filter(
        (r) =>
          r.fresh &&
          !r.override_active &&
          r.level === 'none' &&
          (r.normal_since || r.critical_since),
      )
    : [],
)
function roomName(id: string) {
  return props.snapshot?.rooms.find((r) => r.room_id === id)?.name ?? id
}
function actionable(event: AlertEvent) {
  return !props.acting && !props.monitorError && !event.acknowledged_at
}
function acknowledge(event: AlertEvent) {
  if (actionable(event)) emit('acknowledge', event.id)
}
</script>

<template>
  <section class="active-alerts" aria-label="Aktuelle Meldungen">
    <f7BlockTitle>Aktuelle Meldungen</f7BlockTitle>
    <f7BlockFooter v-if="!snapshot">Warnstatus nicht bestätigt.</f7BlockFooter>
    <f7Block v-else-if="!monitorError && !active.length && !pendingRooms.length"
      >Keine aktiven Meldungen.</f7Block
    >
    <f7List
      v-if="active.length || pendingRooms.length"
      strong
      inset
      dividers-ios
      media-list
      :aria-busy="acting"
    >
      <f7ListItem
        v-for="event in active"
        :key="event.id"
        :swipeout="!event.acknowledged_at"
        :subtitle="roomName(event.room_id) + ' · ' + formatStamp(event.created_at)"
        :text="
          event.payload.temperature_c != null
            ? 'Bei Auslösung: ' + event.payload.temperature_c.toFixed(2) + ' °C'
            : undefined
        "
      >
        <template #title>
          <span class="alert-title" :class="event.severity">{{ alertLabels[event.kind] }}</span>
        </template>
        <template #after>
          <button
            type="button"
            class="confirm-action"
            :disabled="!actionable(event)"
            :aria-label="
              (event.acknowledged_at ? 'Bestätigt: ' : 'Warnung bestätigen: ') +
              alertLabels[event.kind] +
              ', ' +
              roomName(event.room_id)
            "
            @click="acknowledge(event)"
          >
            {{ event.acknowledged_at ? 'Bestätigt' : 'Bestätigen' }}
          </button>
        </template>
        <f7SwipeoutActions v-if="!event.acknowledged_at" right>
          <f7SwipeoutButton close @click.prevent="acknowledge(event)">Bestätigen</f7SwipeoutButton>
        </f7SwipeoutActions>
      </f7ListItem>
      <f7ListItem
        v-for="room in pendingRooms"
        :key="'pending-' + room.room_id"
        :title="room.name + ' – Warnzeit läuft'"
      >
        <template #text>
          <div v-if="room.normal_since">
            Normale Warnbedingung seit {{ formatStamp(room.normal_since) }}
          </div>
          <div v-if="room.critical_since">
            Kritische Warnbedingung seit {{ formatStamp(room.critical_since) }}
          </div>
        </template>
      </f7ListItem>
    </f7List>
    <f7BlockFooter v-if="active.some((event) => !event.acknowledged_at)"
      >Nach links wischen oder auf Bestätigen tippen.</f7BlockFooter
    >
  </section>
</template>

<style scoped>
.active-alerts {
  --f7-swipeout-button-bg-color: var(--sw-green);
}

.active-alerts :deep(.block-title) {
  margin-top: 12px;
}

.alert-title {
  font-weight: 750;
  white-space: normal;
}

.alert-title.warning {
  color: var(--sw-unknown);
}

.alert-title.critical {
  color: var(--sw-closed);
}

.active-alerts :deep(.item-title) {
  white-space: normal;
  overflow-wrap: anywhere;
}

.active-alerts :deep(.item-subtitle) {
  white-space: normal;
  color: var(--sw-muted);
}

.confirm-action {
  background: transparent;
  color: var(--sw-green);
  border: 0;
  font: inherit;
  font-size: 0.8rem;
  font-weight: 750;
  min-height: 44px;
  margin-block: -10px;
  cursor: pointer;
  padding: 0 2px;
}

.confirm-action:disabled {
  color: var(--sw-muted);
  opacity: 0.8;
  cursor: default;
}
</style>
