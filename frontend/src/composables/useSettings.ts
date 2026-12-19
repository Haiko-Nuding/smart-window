import { computed, onMounted, onUnmounted, ref } from 'vue'
import type { MonitoringSettings } from '../types/monitoring'
import { getSettings, saveSettings } from '../services/settings'

export function useSettings(onSaved: () => void | Promise<void>) {
  const settings = ref<MonitoringSettings | null>(null)
  const saved = ref('')
  const busy = ref(false)
  const error = ref('')
  const success = ref('')
  let controller: AbortController | undefined
  let disposed = false
  const dirty = computed(
    () => !!settings.value && JSON.stringify(settings.value) !== saved.value,
  )
  const validation = computed(() => {
    const s = settings.value
    if (!s) return ''
    const fields = [
      [s.normal_temperature_c, 5, 35],
      [s.critical_temperature_c, 0, 34],
      [s.normal_delay_seconds, 5, 3600],
      [s.critical_delay_seconds, 5, 3600],
      [s.outage_delay_seconds, 5, 3600],
      [s.hysteresis_c, 0.01, 5],
    ]
    if (
      fields.some(
        ([v, min, max]) =>
          typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max,
      )
    )
      return 'Bitte alle Zahlenfelder innerhalb der angegebenen Grenzen ausfüllen.'
    if (
      ![
        s.normal_delay_seconds,
        s.critical_delay_seconds,
        s.outage_delay_seconds,
      ].every(Number.isInteger)
    )
      return 'Wartezeiten müssen ganze Sekunden sein.'
    if (s.critical_temperature_c >= s.normal_temperature_c)
      return 'Die kritische Temperaturgrenze muss tiefer als die normale sein.'
    if (s.critical_delay_seconds > s.normal_delay_seconds)
      return 'Die kritische Wartezeit darf nicht länger als die normale sein.'
    if (
      ![s.reminder_time, s.override_end_time].every((t) =>
        /^([01]\d|2[0-3]):[0-5]\d$/.test(t),
      )
    )
      return 'Bitte gültige Uhrzeiten eingeben.'
    return ''
  })

  async function request(method: 'GET' | 'PUT') {
    if (busy.value || disposed) return
    if (
      method === 'PUT' &&
      (!settings.value || validation.value || !dirty.value)
    )
      return
    busy.value = true
    error.value = ''
    success.value = ''
    const abort = new AbortController()
    controller = abort
    const timeout = setTimeout(() => abort.abort(), 10000)
    try {
      const result =
        method === 'PUT'
          ? await saveSettings(settings.value!, abort.signal)
          : await getSettings(abort.signal)
      if (disposed) return
      settings.value = {
        ...result,
        reminder_time: result.reminder_time.slice(0, 5),
        override_end_time: result.override_end_time.slice(0, 5),
      }
      saved.value = JSON.stringify(settings.value)
      if (method === 'PUT') {
        success.value =
          'Einstellungen gespeichert. Geänderte Temperaturregeln setzen laufende Temperaturwarnphasen zurück.'
        void onSaved()
      }
    } catch (err) {
      if (!disposed)
        error.value = abort.signal.aborted
          ? 'Zeitüberschreitung. Bitte erneut versuchen.'
          : `Einstellungen konnten nicht ${method === 'GET' ? 'geladen' : 'gespeichert'} werden (${err instanceof Error ? err.message : 'unbekannter Fehler'}).`
    } finally {
      clearTimeout(timeout)
      busy.value = false
      controller = undefined
    }
  }
  function reset() {
    if (!saved.value || busy.value) return
    settings.value = JSON.parse(saved.value) as MonitoringSettings
    error.value = ''
    success.value = ''
  }
  onMounted(() => void request('GET'))
  onUnmounted(() => {
    disposed = true
    controller?.abort()
  })
  return { settings, dirty, busy, error, success, validation, request, reset }
}
