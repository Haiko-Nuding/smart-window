<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'

import { useMonitoring, formatStamp } from '../services/monitoring'
const {snapshot,active,history,monitorError,actionError,acting,mutate,refresh} = useMonitoring(true)
const alertLabels = {normal:'Temperaturwarnung',critical:'Kritische Temperaturwarnung',evening:'Fenstererinnerung',outage:'Sensor- oder Verbindungsausfall'}
const resolutionLabels: Record<string, string> = {
  settings_changed: 'Einstellungen geändert', window_closed: 'Fenster geschlossen',
  temperature_recovered: 'Temperatur erholt', night_override: 'Nachtausnahme',
  escalated: 'Kritische Eskalation', disabled: 'Überwachung deaktiviert',
  sensor_recovered: 'Sensor wieder verfügbar', day_changed: 'Tageswechsel',
  reminder_disabled: 'Erinnerung deaktiviert'
}
function roomName(id: string) { return snapshot.value?.rooms.find(r=>r.room_id===id)?.name ?? id }
function override(id: string, enable: boolean) { return mutate(`/rooms/${encodeURIComponent(id)}/override`,enable?'PUT':'DELETE') }
interface MonitoringSettings {
  enabled: boolean
  evening_enabled: boolean
  reminder_time: string
  normal_temperature_c: number
  critical_temperature_c: number
  normal_delay_seconds: number
  critical_delay_seconds: number
  outage_delay_seconds: number
  hysteresis_c: number
  override_end_time: string
}

const settings = ref<MonitoringSettings | null>(null)
const saved = ref('')
const busy = ref(false)
const error = ref('')
const success = ref('')
let controller: AbortController | undefined
let disposed = false
const dirty = computed(() => !!settings.value && JSON.stringify(settings.value) !== saved.value)
const validation = computed(() => {
  const s = settings.value
  if (!s) return ''
  const fields = [
    [s.normal_temperature_c, 5, 35], [s.critical_temperature_c, 0, 34],
    [s.normal_delay_seconds, 5, 3600], [s.critical_delay_seconds, 5, 3600],
    [s.outage_delay_seconds, 5, 3600], [s.hysteresis_c, 0.01, 5]
  ]
  if (fields.some(([v, min, max]) => typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max)) return 'Bitte alle Zahlenfelder innerhalb der angegebenen Grenzen ausfüllen.'
  if (![s.normal_delay_seconds, s.critical_delay_seconds, s.outage_delay_seconds].every(Number.isInteger)) return 'Wartezeiten müssen ganze Sekunden sein.'
  if (s.critical_temperature_c >= s.normal_temperature_c) return 'Die kritische Temperaturgrenze muss tiefer als die normale sein.'
  if (s.critical_delay_seconds > s.normal_delay_seconds) return 'Die kritische Wartezeit darf nicht länger als die normale sein.'
  if (![s.reminder_time, s.override_end_time].every(t => /^([01]\d|2[0-3]):[0-5]\d$/.test(t))) return 'Bitte gültige Uhrzeiten eingeben.'
  return ''
})

async function request(method: 'GET' | 'PUT') {
  if (busy.value || disposed) return
  if (method === 'PUT' && (!settings.value || validation.value || !dirty.value)) return
  busy.value = true
  error.value = ''; success.value = ''
  const abort = new AbortController()
  controller = abort
  const timeout = setTimeout(() => abort.abort(), 10000)
  try {
    const response = await fetch('/api/v1/settings', {
      method, cache: 'no-store', signal: abort.signal,
      ...(method === 'PUT' ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(settings.value) } : {})
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const result = await response.json() as MonitoringSettings
    if (disposed) return
    settings.value = { ...result, reminder_time: result.reminder_time.slice(0, 5), override_end_time: result.override_end_time.slice(0, 5) }
    saved.value = JSON.stringify(settings.value)
    if (method === 'PUT') { success.value = 'Einstellungen gespeichert. Geänderte Temperaturregeln setzen laufende Temperaturwarnphasen zurück.'; void refresh() }
  } catch (err) {
    if (!disposed) error.value = abort.signal.aborted ? 'Zeitüberschreitung. Bitte erneut versuchen.' : `Einstellungen konnten nicht ${method === 'GET' ? 'geladen' : 'gespeichert'} werden (${err instanceof Error ? err.message : 'unbekannter Fehler'}).`
  } finally {
    clearTimeout(timeout)
    busy.value = false
    controller = undefined
  }
}
function reset() {
  if (!saved.value || busy.value) return
  settings.value = JSON.parse(saved.value) as MonitoringSettings
  error.value = ''; success.value = ''
}
onMounted(() => void request('GET'))
onUnmounted(() => { disposed = true; controller?.abort() })
</script>

<template>
  <section class="sw-view" aria-labelledby="alerts-title">
    <div class="sw-section-heading"><div><p class="sw-eyebrow">ÜBERWACHUNG</p><h2 id="alerts-title">Warnlogik</h2></div></div>
    <p class="sw-view-intro">Deine Regeln für Fenster und Raumklima.</p>
    <p v-if="monitorError" class="sw-alert" role="alert">Aktualisierung fehlgeschlagen: {{ monitorError }}. {{ snapshot ? 'Letzte bekannte Daten werden angezeigt.' : 'Noch keine bestätigten Daten.' }}</p>
    <p v-if="actionError" class="sw-alert" role="alert">{{ actionError }}</p>
    <p v-if="snapshot && !snapshot.enabled" class="sw-alert">Überwachung deaktiviert.</p>
    <p v-if="snapshot && snapshot.rooms.some(r=>!r.fresh)" class="sw-alert">Mindestens ein Monitoring-Zustand ist nicht aktuell.</p>
    <h3 class="section-title">Aktuelle Meldungen</h3>
    <p v-if="!snapshot" class="hint">Warnstatus nicht bestätigt.</p>
    <p v-else-if="!monitorError && !active.length" class="hint">Keine gespeicherten aktiven Warnungen.</p>
    <div class="settings-grid">
      <article v-for="event in active" :key="event.id" class="settings-card alert-event" :class="event.severity">
        <h3>{{ alertLabels[event.kind] }}</h3>
        <p class="hint">{{ roomName(event.room_id) }} · {{ formatStamp(event.created_at) }}</p>
        <p v-if="event.payload.temperature_c != null">Temperatur bei Auslösung: {{ event.payload.temperature_c.toFixed(2) }} °C</p>
        <button class="sw-refresh" :disabled="acting || !!monitorError || !!event.acknowledged_at" @click="mutate(`/alerts/${encodeURIComponent(event.id)}/acknowledge`,'POST')">{{ event.acknowledged_at ? 'Bestätigt' : 'Warnung bestätigen' }}</button>
      </article>
    </div>
    <div v-if="snapshot?.enabled && !monitorError" class="settings-grid">
      <article v-for="room in snapshot.rooms.filter(r => r.fresh && !r.override_active && r.level === 'none' && (r.normal_since || r.critical_since))" :key="room.room_id" class="settings-card">
        <h3>{{ room.name }} – Warnzeit läuft</h3>
        <p v-if="room.normal_since" class="hint">Normale Warnbedingung seit {{ formatStamp(room.normal_since) }}</p>
        <p v-if="room.critical_since" class="hint">Kritische Warnbedingung seit {{ formatStamp(room.critical_since) }}</p>
      </article>
    </div>
    <h3 class="section-title">Nachtausnahmen</h3>
    <div v-if="snapshot" class="settings-grid">
      <article v-for="room in snapshot.rooms" :key="room.room_id" class="settings-card">
        <h3>{{ room.name }}</h3>
        <p class="hint">{{ room.override_active ? 'Erlaubt bis '+formatStamp(room.suppressed_until) : 'Keine Nachtausnahme' }}</p>
        <p class="hint">Geräteüberwachung bleibt bei aktivierter Überwachung eingeschaltet.</p>
        <button class="sw-refresh" :disabled="acting || !!monitorError" @click="override(room.room_id,!room.override_active)">{{ room.override_active ? 'Ausnahme beenden' : 'Für diese Nacht erlauben' }}</button>
      </article>
    </div>
    <details v-if="snapshot" class="settings-card event-history">
      <summary>Meldungshistorie (letzte 100)</summary>
      <p v-if="!history.length" class="hint">Noch keine Ereignisse.</p>
      <div v-for="event in history" :key="event.id" class="history-entry">
        <strong>{{ alertLabels[event.kind] }} · {{ roomName(event.room_id) }}</strong>
        <p class="hint">{{ formatStamp(event.created_at) }} · {{ event.resolved_at ? 'Aufgelöst '+formatStamp(event.resolved_at) : 'Aktiv' }}{{ event.acknowledged_at ? ' · Bestätigt' : '' }}</p>
        <p v-if="event.resolution" class="hint">Grund: {{ resolutionLabels[event.resolution] ?? event.resolution }}</p>
      </div>
    </details>
    <p v-if="error" class="sw-alert" role="alert">{{ error }}</p>
    <p v-if="busy && !settings" role="status">Einstellungen werden geladen …</p>
    <button v-if="!settings && !busy" class="sw-refresh" @click="request('GET')">Erneut laden</button>
    <form v-if="settings" @submit.prevent="request('PUT')">
      <fieldset class="settings-fields" :disabled="busy">
        <article class="settings-card master">
          <label class="toggle-row"><span><strong>Überwachung</strong><small>{{ settings.enabled ? 'Aktiviert' : 'Deaktiviert' }}</small></span><input v-model="settings.enabled" type="checkbox" role="switch" /></label>
          <p class="hint">Änderungen werden nach dem Speichern beim nächsten Monitoring-Zyklus übernommen.</p>
        </article>
        <h3 class="section-title">Einstellungen</h3>
        <div class="settings-grid">
          <article class="settings-card">
            <label class="toggle-row"><strong>Abendliche Erinnerung</strong><input v-model="settings.evening_enabled" type="checkbox" role="switch" /></label>
            <p class="hint">Erinnerung bei geöffnetem Fenster.</p>
            <label class="field">Uhrzeit<input v-model="settings.reminder_time" type="time" required step="60" /></label>
          </article>
          <article class="settings-card">
            <h3 class="warning-title">Normale Temperaturwarnung</h3><p class="hint">Fenster offen und Temperatur unter dem Grenzwert.</p>
            <label class="field">Temperaturgrenze (°C)<input v-model.number="settings.normal_temperature_c" type="number" min="5" max="35" step="any" required /></label>
            <label class="field">Wartezeit (Sekunden)<input v-model.number="settings.normal_delay_seconds" type="number" min="5" max="3600" step="1" required /></label>
          </article>
          <article class="settings-card">
            <h3 class="critical-title">Kritische Temperaturwarnung</h3><p class="hint">Eskalation bei tieferer Raumtemperatur.</p>
            <label class="field">Temperaturgrenze (°C)<input v-model.number="settings.critical_temperature_c" type="number" min="0" max="34" step="any" required /></label>
            <label class="field">Wartezeit (Sekunden)<input v-model.number="settings.critical_delay_seconds" type="number" min="5" max="3600" step="1" required /></label>
          </article>
          <article class="settings-card">
            <h3>Geräteüberwachung</h3><p class="hint">Wartezeit bis zur Meldung eines Sensorausfalls.</p>
            <label class="field">Ausfallzeit (Sekunden)<input v-model.number="settings.outage_delay_seconds" type="number" min="5" max="3600" step="1" required /></label>
            <label class="field">Hysterese (°C)<input v-model.number="settings.hysteresis_c" type="number" min="0.01" max="5" step="any" required /></label>
            <p class="hint">Temperaturanstieg über die normale Grenze vor automatischer Rücksetzung.</p>
          </article>
          <article class="settings-card">
            <h3>Nachtausnahme</h3><p class="hint">Standard-Endzeit für neue Ausnahmen pro Raum. Bestehende Ausnahmen bleiben unverändert.</p>
            <label class="field">Ende der Ausnahme<input v-model="settings.override_end_time" type="time" step="60" required /></label>
          </article>
        </div>
        <p v-if="validation" class="validation" role="status">{{ validation }}</p>
        <p v-if="success && !dirty" class="success" role="status">{{ success }}</p>
        <p v-if="dirty" class="hint" role="status">Ungespeicherte Änderungen</p>
        <div class="actions"><button type="submit" class="save" :disabled="!dirty || !!validation || busy">{{ busy ? 'Bitte warten …' : 'Einstellungen speichern' }}</button><button type="button" class="sw-refresh" :disabled="!dirty || busy" @click="reset">Änderungen verwerfen</button></div>
      </fieldset>
    </form>
    <p class="sw-view-note">Uhrzeiten gelten für Europe/Zurich. Änderungen werden erst beim Speichern übernommen.</p>
  </section>
</template>

<style scoped>
.settings-fields { border: 0; padding: 0; margin: 0; min-width: 0; }
.settings-grid { display: grid; gap: 14px; }
.settings-card { border: 1px solid var(--sw-border); border-radius: 18px; padding: 18px; background: white; min-width: 0; }
.master { background: var(--sw-neutral); }
.settings-card h3 { font-size: 1rem; margin: 0; }
.section-title { margin: 24px 0 12px; font-size: 1.1rem; }
.toggle-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 44px; }
.toggle-row small { display: block; font-size: .78rem; color: var(--sw-muted); }
.toggle-row input { appearance: none; width: 48px; height: 28px; border: 1px solid #899590; border-radius: 20px; background: #e3e6e5; position: relative; flex: 0 0 48px; cursor: pointer; }
.toggle-row input::before { content: ''; position: absolute; width: 20px; height: 20px; top: 3px; left: 3px; border-radius: 50%; background: white; box-shadow: 0 1px 3px #0003; }
.toggle-row input:checked { background: var(--sw-mint); border-color: var(--sw-green); }
.toggle-row input:checked::before { transform: translateX(20px); background: var(--sw-green); }
.field { display: grid; gap: 6px; margin-top: 14px; color: var(--sw-muted); font-size: .86rem; font-weight: 650; }
.field input { width: 100%; min-width: 0; min-height: 46px; border: 1px solid var(--sw-border); border-radius: 10px; padding: 10px; background: #fff; color: var(--sw-ink); font: inherit; font-size: 1rem; }
.field input:focus-visible, .toggle-row input:focus-visible { outline: 3px solid var(--sw-green); outline-offset: 2px; }
.hint { color: var(--sw-muted); font-size: .83rem; line-height: 1.5; margin: 8px 0 0; }
.warning-title { color: var(--sw-unknown, #92600A); }
.critical-title, .validation { color: var(--sw-closed, #B42318); }
.success { color: var(--sw-open, #237443); }
.actions { display: grid; gap: 10px; margin-top: 18px; }
.save { min-height: 48px; padding: 12px; border: 0; border-radius: 12px; background: var(--sw-burnt); color: white; font-weight: 750; cursor: pointer; }
button:disabled, fieldset:disabled { opacity: .65; cursor: not-allowed; }
@media (min-width: 640px) { .settings-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .actions { grid-template-columns: 1fr 1fr; } }
.alert-event.warning { background: var(--sw-unknown-bg, #FFF4DD); }
.alert-event.critical { background: var(--sw-closed-bg, #FDECEC); }
.alert-event button, .settings-card > button { margin-top: 12px; min-height:44px; }
.event-history { margin: 18px 0; }
.event-history summary { cursor:pointer; font-weight:700; }
.history-entry { padding: 12px 0; border-top:1px solid var(--sw-border); }
</style>
