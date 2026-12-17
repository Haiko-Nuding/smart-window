<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";

import { useMonitoring, formatStamp, duration } from '../services/monitoring';
const {snapshot, monitorError, refresh: refreshMonitoring} = useMonitoring();
const monitorRoom = (id: string) => snapshot.value?.rooms.find(r=>r.room_id===id);
function currentDuration(id: string): string {
  const r=monitorRoom(id);
  if (monitorError.value || !r?.fresh || r.timing_uncertain || !r.opened_at || !snapshot.value) return 'Unbekannt';
  return duration((Date.parse(snapshot.value.checked_at)-Date.parse(r.opened_at))/1000);
}
interface HealthResponse {
  service: string;
  status: string;
  version: string;
}
interface RoomStatus {
  id: string;
  name: string;
  device: string;
  window: "open" | "closed" | "unknown";
  temperature_c: number | null;
  humidity_percent: number | null;
  data_status: "complete" | "partial" | "unavailable";
}
interface SystemStatus {
  home_assistant: "online";
  fetched_at: string;
  rooms: RoomStatus[];
}
type Connection = "pending" | "online" | "unconfirmed";

const health = ref<HealthResponse | null>(null);
const system = ref<SystemStatus | null>(null);
const loading = ref(false);
const error = ref("");
const backend = ref<Connection>("pending");
const homeAssistant = ref<Connection>("pending");
const now = ref(Date.now());
const lastSuccess = ref<number | null>(null);
const REFRESH_INTERVAL = 5000;
let refreshTimer: ReturnType<typeof setInterval> | undefined;
let controller: AbortController | undefined;
let disposed = false;

const rooms = computed(() => system.value?.rooms ?? []);
const openWindows = computed(
  () => rooms.value.filter((r) => r.window === "open").length,
);
const unknownWindows = computed(
  () => rooms.value.filter((r) => r.window === "unknown").length,
);
const totalSensors = computed(() => rooms.value.length * 3);
const availableSensors = computed(() =>
  rooms.value.reduce(
    (count, r) =>
      count +
      Number(r.window !== "unknown") +
      Number(r.temperature_c !== null) +
      Number(r.humidity_percent !== null),
    0,
  ),
);
const stale = computed(
  () =>
    !!system.value &&
    (!!error.value ||
      (lastSuccess.value !== null && now.value - lastSuccess.value > 15000)),
);
const lastUpdate = computed(() =>
  system.value
    ? new Date(system.value.fetched_at).toLocaleTimeString("de-CH", {
        timeZone: "Europe/Zurich",
      })
    : "Noch keine Daten",
);

function formatValue(value: number | null): string {
  return value === null || !Number.isFinite(value) ? "—" : value.toFixed(2);
}
const windowLabels = {
  open: "Offen",
  closed: "Geschlossen",
  unknown: "Unbekannt",
};
const dataLabels = {
  complete: "Sensordaten vollständig",
  partial: "Sensordaten unvollständig",
  unavailable: "Keine Sensordaten verfügbar",
};
const connectionLabels = {
  pending: "Wird geprüft",
  online: "Online",
  unconfirmed: "Nicht bestätigt",
};

async function refreshData() {
  now.value = Date.now();
  if (loading.value || disposed) return;
  loading.value = true;
  const request = new AbortController();
  controller = request;
  const timeout = setTimeout(() => request.abort(), 10000);
  let healthConfirmed = false;
  try {
    const healthResponse = await fetch("/api/v1/health", {
      signal: request.signal,
      cache: "no-store",
    });
    if (!healthResponse.ok)
      throw new Error(`Backend HTTP ${healthResponse.status}`);
    health.value = (await healthResponse.json()) as HealthResponse;
    healthConfirmed = health.value.status === "ok";
    backend.value = healthConfirmed ? "online" : "unconfirmed";
    if (!healthConfirmed) throw new Error("Backend meldet einen Fehler");

    const statusResponse = await fetch("/api/v1/status", {
      signal: request.signal,
      cache: "no-store",
    });
    if (!statusResponse.ok)
      throw new Error(
        `Sensordaten nicht verfügbar (HTTP ${statusResponse.status})`,
      );
    const result = (await statusResponse.json()) as SystemStatus;
    if (result.home_assistant !== "online" || !Array.isArray(result.rooms)) {
      throw new Error("Ungültige Statusantwort");
    }
    system.value = result;
    homeAssistant.value = "online";
    lastSuccess.value = Date.now();
    error.value = "";
  } catch (err) {
    if (disposed) return;
    backend.value = healthConfirmed ? "online" : "unconfirmed";
    homeAssistant.value = "unconfirmed";
    error.value = request.signal.aborted
      ? "Zeitüberschreitung beim Datenabruf"
      : err instanceof Error
        ? err.message
        : "Unbekannter Verbindungsfehler";
  } finally {
    clearTimeout(timeout);
    now.value = Date.now();
    loading.value = false;
    controller = undefined;
  }
}
function onVisibilityChange() {
  if (document.visibilityState === "visible") void refreshData();
}
onMounted(() => {
  void refreshData();
  refreshTimer = setInterval(() => void refreshData(), REFRESH_INTERVAL);
  document.addEventListener("visibilitychange", onVisibilityChange);
});
onUnmounted(() => {
  disposed = true;
  clearInterval(refreshTimer);
  controller?.abort();
  document.removeEventListener("visibilitychange", onVisibilityChange);
});
</script>

<template>
  <section class="sw-dashboard" aria-label="Dashboard">
    <section class="sw-connections" aria-label="Verbindungsstatus">
      <div class="sw-connection">
        <span class="sw-dot" :class="backend"></span
        ><span
          >Backend <strong>{{ connectionLabels[backend] }}</strong></span
        >
      </div>
      <div class="sw-connection">
        <span class="sw-dot" :class="homeAssistant"></span
        ><span
          >Home Assistant
          <strong>{{ connectionLabels[homeAssistant] }}</strong></span
        >
      </div>
    </section>

    <div class="sw-section-heading">
      <div>
        <p class="sw-eyebrow">ÜBERSICHT</p>
        <h2>Deine Räume</h2>
      </div>
      <button
        class="sw-refresh"
        type="button"
        :disabled="loading"
        @click="refreshData(); refreshMonitoring()"
        aria-label="Sensordaten aktualisieren"
        :aria-busy="loading"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
          :class="{ 'sw-spin': loading }"
          aria-hidden="true"
        >
          <path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />
        </svg>
        <span>Aktualisieren</span>
      </button>
    </div>

    <section v-if="error || stale" class="sw-alert" role="status">
      <strong>{{
        error
          ? "Verbindung nicht bestätigt"
          : "Letzter Datenabruf liegt länger zurück"
      }}</strong>
      <p v-if="error">{{ error }}</p>
      <p v-if="system">
        Die folgenden Werte stammen vom letzten erfolgreichen Abruf und sind
        möglicherweise veraltet.
      </p>
    </section>
    <p v-if="loading && !system" class="sw-empty" role="status">
      Sensordaten werden geladen …
    </p>
    <p v-else-if="!system && !loading && !error" class="sw-empty">
      Noch keine Sensordaten verfügbar.
    </p>

    <div v-if="system" :class="{ 'sw-stale': stale }">
      <section class="sw-summary" aria-label="Sensorübersicht">
        <article
          class="sw-stat"
          :class="{
            'sw-stat-unknown': stale || unknownWindows > 0,
            'sw-stat-open': !stale && unknownWindows === 0 && openWindows > 0,
            'sw-stat-closed':
              !stale && unknownWindows === 0 && openWindows === 0,
          }"
        >
          <p>Offene Fenster</p>
          <strong
            >{{ openWindows }} <small>/ {{ rooms.length }}</small></strong
          >
          <span v-if="unknownWindows" class="sw-note"
            >{{ unknownWindows }} unbekannt</span
          >
          <span v-else class="sw-note">{{
            stale ? "Letzter bekannter Stand" : "Fensterzustände"
          }}</span>
        </article>
        <article class="sw-stat">
          <p>Verfügbare Sensoren</p>
          <strong
            >{{ availableSensors }} <small>/ {{ totalSensors }}</small></strong
          >
          <span class="sw-note">{{
            stale
              ? "Letzter bekannter Stand"
              : availableSensors === totalSensors
                ? "Alle Daten vorhanden"
                : "Daten teilweise fehlend"
          }}</span>
        </article>
      </section>

      <section class="sw-rooms" aria-label="Räume">
        <article v-for="room in rooms" :key="room.id" class="sw-room">
          <div class="sw-room-head">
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
            <div class="sw-room-name">
              <h3>{{ room.name }}</h3>
              <p>{{ room.device }}</p>
            </div>
            <span class="sw-window" :class="room.window">{{
              windowLabels[room.window]
            }}</span>
          </div>
          <div class="sw-metrics">
            <div class="sw-metric">
              <p>Temperatur</p>
              <strong
                >{{ formatValue(room.temperature_c) }}
                <small v-if="room.temperature_c !== null">°C</small></strong
              >
            </div>
            <div class="sw-metric">
              <p>Luftfeuchtigkeit</p>
              <strong
                >{{ formatValue(room.humidity_percent) }}
                <small v-if="room.humidity_percent !== null">%</small></strong
              >
            </div>
          </div>
          <div class="sw-window-history">
            <template v-if="!monitorError && monitorRoom(room.id)?.fresh && !stale && monitorRoom(room.id)?.last_window === room.window && room.window !== 'unknown'">
              <p v-if="room.window === 'open'">Geöffnet seit: <strong>{{ monitorRoom(room.id)?.timing_uncertain ? 'Unbekannt' : formatStamp(monitorRoom(room.id)?.opened_at) }}</strong></p>
              <p v-else>Zuletzt geöffnet: <strong>{{ formatStamp(monitorRoom(room.id)?.last_opened_at) }}</strong></p>
              <p>{{ room.window === 'open' ? 'Öffnungsdauer' : 'Letzte Öffnungsdauer' }}: <strong>{{ room.window === 'open' ? currentDuration(room.id) : duration(monitorRoom(room.id)?.last_open_duration) }}</strong></p>
            </template>
            <p v-else>Fensterhistorie derzeit nicht bestätigt.</p>
            <template v-if="!monitorError && monitorRoom(room.id)?.fresh && !stale">
              <p v-if="monitorRoom(room.id)?.override_active">Nachtausnahme bis <strong>{{ formatStamp(monitorRoom(room.id)?.suppressed_until) }}</strong></p>
              <p v-if="(monitorRoom(room.id)?.active_alert_count ?? 0) > 0"><RouterLink to="/alerts">{{ monitorRoom(room.id)?.active_alert_count }} aktive Meldung(en)</RouterLink></p>
              <p v-else-if="snapshot?.enabled && !monitorRoom(room.id)?.override_active && (monitorRoom(room.id)?.normal_since || monitorRoom(room.id)?.critical_since)"><RouterLink to="/alerts">Warnzeit läuft</RouterLink></p>
              <p v-else>{{ snapshot?.enabled ? 'Keine gespeicherten aktiven Warnungen' : 'Überwachung deaktiviert' }}</p>
            </template>
            <p v-else>Warnstatus nicht bestätigt{{ monitorError ? ' – Abruf fehlgeschlagen' : '' }}.</p>
          </div>
          <div class="sw-room-foot">
            <span class="sw-dot" :class="room.data_status"></span
            >{{ dataLabels[room.data_status] }}
          </div>
        </article>
      </section>
    </div>

    <footer class="sw-footer">
      <p>
        Letzter erfolgreicher Abruf: <strong>{{ lastUpdate }}</strong>
      </p>
      <p>Aktualisierung alle 5 Sekunden bei geöffneter App.</p>
      <p class="sw-version">Smart Window · API {{ health?.version ?? "—" }}</p>
    </footer>
  </section>
</template>

<style scoped>
.sw-window-history { border-top:1px solid var(--sw-border); margin-top:14px; padding-top:8px; font-size:.82rem; color:var(--sw-muted); }
.sw-window-history p { margin:6px 0; }
.sw-window-history strong { color:var(--sw-ink); }
.sw-window-history a { color:var(--sw-burnt); }
</style>
