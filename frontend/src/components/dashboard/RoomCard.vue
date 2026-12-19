<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import type { RoomStatus } from '../../types/api'
import type { MonitorRoom } from '../../types/monitoring'
import { duration, formatStamp } from '../../utils/format'
import BaseCard from '../ui/BaseCard.vue'
import MetricCard from '../ui/MetricCard.vue'
import StatusDot from '../ui/StatusDot.vue'
import WindowBadge from '../ui/WindowBadge.vue'

const props = defineProps<{
  room: RoomStatus
  monitor?: MonitorRoom
  monitorError: string
  stale: boolean
  enabled?: boolean
  checkedAt?: string
}>()
const dataLabels = {
  complete: 'Sensordaten vollständig',
  partial: 'Sensordaten unvollständig',
  unavailable: 'Keine Sensordaten verfügbar',
}
const currentDuration = computed(() => {
  const r = props.monitor
  if (
    props.monitorError ||
    !r?.fresh ||
    r.timing_uncertain ||
    !r.opened_at ||
    !props.checkedAt
  )
    return 'Unbekannt'
  return duration(
    (Date.parse(props.checkedAt) - Date.parse(r.opened_at)) / 1000,
  )
})
</script>
<template>
  <BaseCard variant="room" :stale="stale">
    <div class="room-head">
      <div class="sw-room-icon" :class="room.window" aria-hidden="true">
        <svg
          viewBox="0 0 28 28"
          fill="none"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <rect x="4" y="3" width="20" height="22" rx="2" />
          <template v-if="room.window === 'open'">
            <path d="M14 5 21 8v12l-7 3zM14 5v18M7 14h4" />
          </template>
          <template v-else-if="room.window === 'closed'">
            <path d="M14 4v20M5 14h18" />
          </template>
          <template v-else>
            <path d="M11 10a3 3 0 1 1 4 3c-1 .5-1 1.5-1 2M14 19h.01" />
          </template>
        </svg>
      </div>
      <div class="room-name">
        <h3>{{ room.name }}</h3>
        <p>{{ room.device }}</p>
      </div>
      <WindowBadge :state="room.window" />
    </div>
    <div class="metrics">
      <MetricCard label="Temperatur" :value="room.temperature_c" unit="°C" />
      <MetricCard
        label="Luftfeuchtigkeit"
        :value="room.humidity_percent"
        unit="%"
      />
    </div>
    <div class="sw-window-history">
      <template
        v-if="
          !monitorError &&
          monitor?.fresh &&
          !stale &&
          monitor?.last_window === room.window &&
          room.window !== 'unknown'
        "
      >
        <p v-if="room.window === 'open'">
          Geöffnet seit:
          <strong>{{
            monitor?.timing_uncertain
              ? 'Unbekannt'
              : formatStamp(monitor?.opened_at)
          }}</strong>
        </p>
        <p v-else>
          Zuletzt geöffnet:
          <strong>{{ formatStamp(monitor?.last_opened_at) }}</strong>
        </p>
        <p>
          {{
            room.window === 'open' ? 'Öffnungsdauer' : 'Letzte Öffnungsdauer'
          }}:
          <strong>{{
            room.window === 'open'
              ? currentDuration
              : duration(monitor?.last_open_duration)
          }}</strong>
        </p>
      </template>
      <p v-else>Fensterhistorie derzeit nicht bestätigt.</p>
      <template v-if="!monitorError && monitor?.fresh && !stale">
        <p v-if="monitor?.override_active">
          Nachtausnahme bis
          <strong>{{ formatStamp(monitor?.suppressed_until) }}</strong>
        </p>
        <p v-if="(monitor?.active_alert_count ?? 0) > 0">
          <RouterLink to="/alerts"
            >{{ monitor?.active_alert_count }} aktive Meldung(en)</RouterLink
          >
        </p>
        <p
          v-else-if="
            enabled &&
            !monitor?.override_active &&
            (monitor?.normal_since || monitor?.critical_since)
          "
        >
          <RouterLink to="/alerts">Warnzeit läuft</RouterLink>
        </p>
        <p v-else>
          {{
            enabled
              ? 'Keine gespeicherten aktiven Warnungen'
              : 'Überwachung deaktiviert'
          }}
        </p>
      </template>
      <p v-else>
        Warnstatus nicht bestätigt{{
          monitorError ? ' – Abruf fehlgeschlagen' : ''
        }}.
      </p>
    </div>

    <div class="room-foot">
      <StatusDot :status="room.data_status" />{{ dataLabels[room.data_status] }}
    </div>
  </BaseCard>
</template>
<style scoped>
.room-head {
  display: flex;
  align-items: center;
  gap: 10px;
}
.sw-room-icon {
  flex: 0 0 44px;
  height: 44px;
  display: grid;
  place-items: center;
  border-radius: 13px;
  background: var(--sw-neutral);
  color: var(--sw-muted);
}
.sw-room-icon svg {
  width: 26px;
  height: 26px;
}
.sw-room-icon.open {
  color: var(--sw-open);
  background: var(--sw-open-bg);
}
.sw-room-icon.closed {
  color: var(--sw-closed);
  background: var(--sw-closed-bg);
}
.sw-room-icon.unknown {
  color: var(--sw-unknown);
  background: var(--sw-unknown-bg);
}
.room-name {
  flex: 1;
  min-width: 0;
}
.room-name h3 {
  font-size: 1.05rem;
  letter-spacing: -0.02em;
  margin: 0;
  overflow-wrap: anywhere;
}
.room-name p {
  font-size: 0.66rem;
  color: var(--sw-muted);
  margin: 4px 0 0;
  overflow-wrap: anywhere;
}
.metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin: 17px 0 13px;
}
.room-foot {
  display: flex;
  gap: 7px;
  align-items: center;
  color: var(--sw-muted);
  font-size: 0.73rem;
  padding: 2px 0;
}
.sw-window-history {
  border-top: 1px solid var(--sw-border);
  margin-top: 14px;
  padding-top: 8px;
  font-size: 0.82rem;
  color: var(--sw-muted);
}
.sw-window-history p {
  margin: 6px 0;
}
.sw-window-history strong {
  color: var(--sw-ink);
}
.sw-window-history a {
  color: var(--sw-burnt);
}
@media (max-width: 340px) {
  .room-head {
    gap: 7px;
  }
  .sw-room-icon {
    flex-basis: 36px;
    height: 36px;
  }
}
@media (min-width: 900px) {
  .metrics {
    gap: 12px;
  }
  .room-name h3 {
    font-size: 1.2rem;
  }
}
</style>
