
<script setup lang="ts">
import {
  ref,
  computed,
  onMounted,
  onUnmounted
} from 'vue'

interface HealthResponse {
  service: string
  status: string
  version: string
}

interface RoomStatus {
  id: string
  name: string
  device: string
  window: 'open' | 'closed' | 'unknown'
  temperature_c: number | null
  humidity_percent: number | null
  data_status: 'complete' | 'partial' | 'unavailable'
}

interface SystemStatus {
  home_assistant: 'online'
  fetched_at: string
  rooms: RoomStatus[]
}

const health = ref<HealthResponse | null>(null)
const system = ref<SystemStatus | null>(null)

const loading = ref(false)
const error = ref('')

const backendOnline = ref(false)
const homeAssistantOnline = ref(false)

const REFRESH_INTERVAL = 5000

let refreshTimer: ReturnType<typeof setInterval> | undefined
let controller: AbortController | undefined

const rooms = computed(() => system.value?.rooms ?? [])

const openWindows = computed(() =>
  rooms.value.filter(room => room.window === 'open').length
)

const unknownWindows = computed(() =>
  rooms.value.filter(room => room.window === 'unknown').length
)

const totalSensors = computed(() => rooms.value.length * 3)

const availableSensors = computed(() =>
  rooms.value.reduce((count, room) => {
    return count
      + Number(room.window !== 'unknown')
      + Number(room.temperature_c !== null)
      + Number(room.humidity_percent !== null)
  }, 0)
)

const lastUpdate = computed(() => {
  if (!system.value) return 'Noch keine Daten'

  return new Date(system.value.fetched_at)
    .toLocaleTimeString('de-CH', {
      timeZone: 'Europe/Zurich'
    })
})

function formatValue(
  value: number | null,
  unit: string
): string {
  return value === null
    ? '—'
    : `${value.toFixed(2)} ${unit}`
}

function windowLabel(state: RoomStatus['window']): string {
  switch (state) {
    case 'open':
      return 'Open'
    case 'closed':
      return 'Closed'
    default:
      return 'Unknown'
  }
}

function dataLabel(status: RoomStatus['data_status']): string {
  switch (status) {
    case 'complete':
      return 'Sensordaten vollständig'
    case 'partial':
      return 'Sensordaten unvollständig'
    default:
      return 'Sensordaten nicht verfügbar'
  }
}

async function refreshData() {
  if (loading.value) return

  loading.value = true
  error.value = ''

  const request = new AbortController()
  controller = request

  const timeout = setTimeout(() => request.abort(), 10000)

  try {
    const healthResponse = await fetch('/api/v1/health', {
      signal: request.signal,
      cache: 'no-store'
    })

    if (!healthResponse.ok) {
      throw new Error(`Backend HTTP ${healthResponse.status}`)
    }

    health.value = await healthResponse.json()
    backendOnline.value = health.value?.status === 'ok'

    if (!backendOnline.value) {
      throw new Error('Backend meldet einen Fehler')
    }

    const statusResponse = await fetch('/api/v1/status', {
      signal: request.signal,
      cache: 'no-store'
    })

    if (!statusResponse.ok) {
      homeAssistantOnline.value = false

      throw new Error(
        `Sensordaten nicht verfügbar: HTTP ${statusResponse.status}`
      )
    }

    system.value = await statusResponse.json()
    homeAssistantOnline.value =
      system.value?.home_assistant === 'online'

  } catch (err) {
    if (!health.value || !backendOnline.value) {
      backendOnline.value = false
    }

    homeAssistantOnline.value = false

    error.value = err instanceof Error
      ? err.message
      : 'Unbekannter Verbindungsfehler'

  } finally {
    clearTimeout(timeout)
    loading.value = false
  }
}

async function update() {
  if (loading.value) return

  // Verbindungsstatus bei jedem Abruf neu prüfen.
  backendOnline.value = false

  await refreshData()
}

onMounted(() => {
  void update()

  refreshTimer = setInterval(() => {
    void update()
  }, REFRESH_INTERVAL)
})

onUnmounted(() => {
  clearInterval(refreshTimer)
  controller?.abort()
})
</script>

<template>
  <main class="container">

    <header>
      <p class="brand">TOFUBOX / IOT</p>
      <h1>Smart Window</h1>
      <p class="muted">Intelligent Window Monitoring</p>
    </header>

    <section class="connection-bar">
      <span
        :class="backendOnline ? 'online' : 'offline'"
      >
        ● Backend
        {{ backendOnline ? 'online' : 'nicht bestätigt' }}
      </span>

      <span
        :class="homeAssistantOnline ? 'online' : 'offline'"
      >
        ● Home Assistant
        {{ homeAssistantOnline ? 'online' : 'nicht bestätigt' }}
      </span>
    </section>

    <section v-if="error" class="error-box" role="alert">
      <strong>Verbindungsproblem</strong>
      <p>{{ error }}</p>

      <p v-if="system">
        Die angezeigten Werte stammen vom letzten
        erfolgreichen Datenabruf und sind nicht aktuell.
      </p>
    </section>

    <p v-if="loading && !system">
      Sensordaten werden geladen ...
    </p>

    <template v-if="system">

      <div :class="{ 'stale-data': error }">

        <section class="summary-grid">
          <article class="card">
            <p class="muted">Offene Fenster</p>

            <strong class="summary-value open">
              {{ openWindows }} / {{ rooms.length }}
            </strong>

            <p v-if="unknownWindows" class="unknown">
              {{ unknownWindows }} unbekannt
            </p>
          </article>

          <article class="card">
            <p class="muted">Verfügbare Sensoren</p>

            <strong
              class="summary-value"
              :class="
                availableSensors === totalSensors
                  ? 'online'
                  : 'unknown'
              "
            >
              {{ availableSensors }} / {{ totalSensors }}
            </strong>
          </article>
        </section>

        <section class="room-grid">

          <article
            v-for="room in rooms"
            :key="room.id"
            class="card room-card"
          >
            <div class="room-header">

              <div>
                <h2>{{ room.name }}</h2>
                <p class="muted device-name">
                  {{ room.device }}
                </p>
              </div>

              <span
                class="window-status"
                :class="room.window"
              >
                ● {{ windowLabel(room.window) }}
              </span>

            </div>

            <div class="divider"></div>

            <div class="sensor-grid">

              <div>
                <p class="muted">Temperatur</p>

                <strong class="sensor-value">
                  {{ formatValue(room.temperature_c, '°C') }}
                </strong>
              </div>

              <div>
                <p class="muted">Luftfeuchtigkeit</p>

                <strong class="sensor-value humidity">
                  {{ formatValue(room.humidity_percent, '%') }}
                </strong>
              </div>

            </div>

            <p
              class="data-status"
              :class="{
                online: room.data_status === 'complete',
                unknown: room.data_status === 'partial',
                offline: room.data_status === 'unavailable'
              }"
            >
              ● {{ dataLabel(room.data_status) }}
            </p>

          </article>

        </section>
      </div>

    </template>

    <section class="refresh-section">
      <button
        :disabled="loading"
        @click="update"
      >
        {{ loading ? 'Aktualisiere ...' : 'Jetzt aktualisieren' }}
      </button>

      <p class="muted update-time" aria-live="polite">
        Letzte erfolgreiche Aktualisierung: {{ lastUpdate }}
      </p>

      <p class="muted update-time">
        Automatische Aktualisierung alle 5 Sekunden
      </p>
    </section>

    <footer>
      Smart Window · Development Build 0.2.0
      <br />
      API-Version: {{ health?.version ?? '—' }}
    </footer>

  </main>
</template>

<style>
:root {
  font-family: system-ui, sans-serif;
  color: #f3f4f6;
  background: #111827;
  color-scheme: dark;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
}

.container {
  max-width: 1000px;
  margin: 0 auto;
  padding: 32px 20px;
}

.brand {
  color: #94a3b8;
  font-size: 12px;
  letter-spacing: 2px;
}

h1 {
  font-size: 32px;
  margin: 12px 0;
}

h2 {
  font-size: 20px;
  margin: 0;
}

.muted {
  color: #94a3b8;
  font-size: 14px;
}

.connection-bar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 12px;
  margin: 24px 0;
  font-size: 13px;
}

.card {
  background: #1f2937;
  border: 1px solid #374151;
  border-radius: 16px;
  padding: 20px;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}

.summary-grid p {
  margin-top: 0;
}

.summary-value {
  font-size: 30px;
}

.room-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.room-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.device-name {
  margin: 6px 0 0;
  font-size: 12px;
}

.window-status {
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
}

.divider {
  height: 1px;
  background: #374151;
  margin: 20px 0;
}

.sensor-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.sensor-grid p {
  margin: 0 0 8px;
  font-size: 12px;
}

.sensor-value {
  font-size: clamp(18px, 4vw, 28px);
  font-variant-numeric: tabular-nums;
}

.humidity {
  color: #93c5fd;
}

.online,
.closed {
  color: #4ade80;
}

.open {
  color: #fb923c;
}

.unknown {
  color: #fbbf24;
}

.offline {
  color: #f87171;
}

.data-status {
  margin: 24px 0 0;
  font-size: 12px;
}

.error-box {
  background: #450a0a;
  border: 1px solid #991b1b;
  color: #fecaca;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 20px;
}

.stale-data {
  opacity: 0.6;
}

.refresh-section {
  margin-top: 24px;
}

button {
  width: 100%;
  padding: 14px;
  border: none;
  border-radius: 10px;
  background: #2563eb;
  color: white;
  font-size: 15px;
  cursor: pointer;
}

button:hover:not(:disabled) {
  background: #1d4ed8;
}

button:disabled {
  opacity: 0.5;
  cursor: wait;
}

.update-time {
  text-align: center;
  font-size: 12px;
}

footer {
  color: #94a3b8;
  font-size: 12px;
  line-height: 1.8;
  margin-top: 24px;
  text-align: center;
}

@media (max-width: 700px) {
  .room-grid {
    grid-template-columns: 1fr;
  }

  .container {
    padding: 24px 16px;
  }

  .summary-grid {
    gap: 10px;
  }

  .card {
    padding: 16px;
  }
}
</style>
