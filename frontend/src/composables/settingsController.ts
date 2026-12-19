import { computed, ref, watch } from 'vue'
import type { MonitoringSettings } from '../types/monitoring'

interface SettingsApi {
  load: (signal: AbortSignal) => Promise<MonitoringSettings>
  save: (settings: MonitoringSettings, signal: AbortSignal) => Promise<MonitoringSettings>
}

function normalize(settings: MonitoringSettings): MonitoringSettings {
  return {
    ...settings,
    reminder_time: settings.reminder_time.slice(0, 5),
    override_end_time: settings.override_end_time.slice(0, 5),
  }
}

function equal(a: MonitoringSettings, b: MonitoringSettings) {
  return (Object.keys(b) as (keyof MonitoringSettings)[]).every((key) => a[key] === b[key])
}

export function createSettingsController(
  api: SettingsApi,
  onSaved: () => void | Promise<void>,
  debounceMs = 800,
) {
  const settings = ref<MonitoringSettings | null>(null)
  const persisted = ref<MonitoringSettings | null>(null)
  const loading = ref(false)
  const saving = ref(false)
  const loadError = ref('')
  const saveError = ref('')
  const uncertain = ref(false)
  let timer: ReturnType<typeof setTimeout> | undefined
  let controller: AbortController | undefined
  let disposed = false
  let applying = false
  let revision = 0
  const dirty = computed(
    () => !!settings.value && !!persisted.value && !equal(settings.value, persisted.value),
  )
  const pending = computed(() => dirty.value || saving.value || uncertain.value)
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
        ([v, min, max]) => typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max,
      )
    )
      return 'Bitte alle Zahlenfelder innerhalb der angegebenen Grenzen ausfüllen.'
    if (
      ![s.normal_delay_seconds, s.critical_delay_seconds, s.outage_delay_seconds].every(
        Number.isInteger,
      )
    )
      return 'Wartezeiten müssen ganze Sekunden sein.'
    if (s.critical_temperature_c >= s.normal_temperature_c)
      return 'Die kritische Temperaturgrenze muss tiefer als die normale sein.'
    if (s.critical_delay_seconds > s.normal_delay_seconds)
      return 'Die kritische Wartezeit darf nicht länger als die normale sein.'
    if (![s.reminder_time, s.override_end_time].every((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t)))
      return 'Bitte gültige Uhrzeiten eingeben.'
    return ''
  })

  function apply(result: MonitoringSettings, replaceDraft: boolean) {
    applying = true
    try {
      persisted.value = normalize(result)
      if (replaceDraft) settings.value = { ...persisted.value }
    } finally {
      applying = false
    }
  }

  function schedule() {
    clearTimeout(timer)
    if (disposed || saving.value || !settings.value || validation.value || saveError.value) return
    if (!dirty.value && !uncertain.value) return
    timer = setTimeout(() => void save(), debounceMs)
  }

  const stop = watch(
    settings,
    () => {
      if (applying || disposed) return
      revision++
      saveError.value = ''
      schedule()
    },
    { deep: true, flush: 'sync' },
  )

  async function load() {
    if (disposed || loading.value || settings.value) return
    loading.value = true
    loadError.value = ''
    const abort = new AbortController()
    controller = abort
    const timeout = setTimeout(() => abort.abort(), 10000)
    try {
      const result = await api.load(abort.signal)
      if (disposed) return
      apply(result, true)
    } catch (err) {
      if (!disposed)
        loadError.value = 'Einstellungen konnten nicht geladen werden: ' + message(err, abort)
    } finally {
      clearTimeout(timeout)
      controller = undefined
      loading.value = false
    }
  }

  function message(err: unknown, abort: AbortController) {
    return abort.signal.aborted
      ? 'Zeitüberschreitung'
      : err instanceof Error
        ? err.message
        : 'Unbekannter Fehler'
  }

  async function save() {
    clearTimeout(timer)
    if (
      disposed ||
      saving.value ||
      !settings.value ||
      validation.value ||
      (!dirty.value && !uncertain.value)
    )
      return
    const draft = { ...settings.value }
    const sentRevision = revision
    saving.value = true
    saveError.value = ''
    const abort = new AbortController()
    controller = abort
    const timeout = setTimeout(() => abort.abort(), 10000)
    try {
      const result = await api.save(draft, abort.signal)
      if (disposed) return
      // Never replace newer local edits with an older response.
      apply(result, revision === sentRevision)
      uncertain.value = false
      // Monitoring refresh must not turn a successful write into a save failure.
      void Promise.resolve()
        .then(onSaved)
        .catch(() => {})
    } catch (err) {
      if (!disposed) {
        uncertain.value = true
        saveError.value = 'Speicherung nicht bestätigt: ' + message(err, abort)
      }
    } finally {
      clearTimeout(timeout)
      controller = undefined
      saving.value = false
      // A newer valid edit waits until the previous write is confirmed.
      schedule()
    }
  }

  function resetDraft() {
    if (saving.value || !persisted.value || uncertain.value) return
    settings.value = { ...persisted.value }
  }

  function dispose() {
    disposed = true
    stop()
    clearTimeout(timer)
    controller?.abort()
  }

  return {
    settings,
    loading,
    saving,
    loadError,
    saveError,
    uncertain,
    dirty,
    pending,
    validation,
    load,
    save,
    resetDraft,
    dispose,
  }
}
